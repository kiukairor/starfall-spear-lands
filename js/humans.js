// Realistic people: skinned 3D bodies (assets/humans.js) driven by motion-captured animations.
// The animations come from one library (Quaternius Universal Animation Library, CC0) and are moved onto
// every body's own skeleton when the game starts ("retargeting"), so all people share the same moves.
// Hair, hats, masks, capes, shields and weapons are attached to the bones of the head, chest and hands.
// Until the bodies are loaded (or if loading fails) the game uses the older hand-built characters.

const HUMANS = { ready: false, failed: false, version: 0, anims: null, bases: {}, log: [] };
const humanLog = msg => HUMANS.log.push(msg + ' ' + Math.round(performance.now()));

// Bodies: 'man' (Ready Player Me avatar), 'woman' (Mixamo Michelle), 'trooper' (Mixamo Vanguard, armoured with a mask).
const HUMAN_BASES = { man: 'rpm', woman: 'michelle', trooper: 'soldier' };

// The animations kept in assets/humans.js, and how fast the walk cycles move (metres per second at 1.8 m tall).
const HUMAN_CLIPS = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Roll', 'Sword_Attack', 'Sword_Idle',
  'Punch_Jab', 'Punch_Cross', 'Pistol_Idle_Loop', 'Pistol_Aim_Neutral', 'Pistol_Shoot', 'Hit_Chest', 'Death01',
  'Swim_Fwd_Loop', 'Swim_Idle_Loop', 'Driving_Loop', 'Idle_Talking_Loop', 'Spell_Simple_Shoot', 'Interact', 'Dance_Loop'];
const GAIT = { Walk_Loop: 1.45, Jog_Fwd_Loop: 3.5, Sprint_Loop: 6.0, Swim_Fwd_Loop: 1.2 };
const ONCE_CLIPS = new Set(['Roll', 'Death01', 'Hit_Chest', 'Sword_Attack', 'Punch_Jab', 'Punch_Cross', 'Pistol_Shoot', 'Spell_Simple_Shoot', 'Interact']);

// Bone names: [our name, Mixamo name, Rigify name]. Names are compared without case, "mixamorig" or punctuation.
const HUMAN_BONES = [['hips', 'Hips', 'DEF-hips'], ['spine', 'Spine', 'DEF-spine.001'], ['spine1', 'Spine1', 'DEF-spine.002'],
  ['spine2', 'Spine2', 'DEF-spine.003'], ['neck', 'Neck', 'DEF-neck'], ['head', 'Head', 'DEF-head']];
for (const [s, side, r] of [['L', 'Left', 'L'], ['R', 'Right', 'R']]) {
  HUMAN_BONES.push(['shoulder' + s, side + 'Shoulder', 'DEF-shoulder.' + r], ['arm' + s, side + 'Arm', 'DEF-upper_arm.' + r],
    ['foreArm' + s, side + 'ForeArm', 'DEF-forearm.' + r], ['hand' + s, side + 'Hand', 'DEF-hand.' + r]);
  for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) {
    HUMAN_BONES.push([f.toLowerCase() + s + i, side + 'Hand' + f + i, `DEF-f_${f.toLowerCase()}.0${i}.${r}`]);
  }
  for (let i = 1; i <= 3; i++) HUMAN_BONES.push(['thumb' + s + i, side + 'HandThumb' + i, `DEF-thumb.0${i}.${r}`]);
  HUMAN_BONES.push(['upLeg' + s, side + 'UpLeg', 'DEF-thigh.' + r], ['leg' + s, side + 'Leg', 'DEF-shin.' + r],
    ['foot' + s, side + 'Foot', 'DEF-foot.' + r], ['toe' + s, side + 'ToeBase', 'DEF-toe.' + r]);
}
// The bone each bone points at, used to line up arms and legs between skeletons.
const BONE_CHILD = { hips: 'spine', spine: 'spine1', spine1: 'spine2', spine2: 'neck', neck: 'head' };
for (const s of ['L', 'R']) {
  Object.assign(BONE_CHILD, { ['shoulder' + s]: 'arm' + s, ['arm' + s]: 'foreArm' + s, ['foreArm' + s]: 'hand' + s,
    ['hand' + s]: 'middle' + s + '1', ['upLeg' + s]: 'leg' + s, ['leg' + s]: 'foot' + s, ['foot' + s]: 'toe' + s });
  for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (let i = 1; i < 3; i++) BONE_CHILD[f + s + i] = f + s + (i + 1);
}
// Upper body: these bones follow aiming, attacks and gestures while the legs keep walking.
const UPPER_RE = /^(spine2|neck|head|shoulder|arm|foreArm|hand|index|middle|ring|pinky|thumb)/;

const normBone = n => n.toLowerCase().replace(/^mixamorig/, '').replace(/[^a-z0-9]/g, '');

function findBones(root) {
  const byNorm = {};
  root.traverse(o => { if (o.isBone || o.type === 'Object3D' || o.isObject3D) byNorm[normBone(o.name)] = byNorm[normBone(o.name)] || o; });
  const out = {};
  for (const [id, mixamo, rigify] of HUMAN_BONES) {
    const b = byNorm[normBone(mixamo)] || byNorm[normBone(rigify)];
    if (b) out[id] = b;
  }
  return out;
}

function assetBuffer(key) {
  const s = atob(SF_ASSETS[key]);
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u.buffer;
}

function parseGlb(key) {
  return new Promise((resolve, reject) => new THREE.GLTFLoader().parse(assetBuffer(key), '', resolve, reject));
}

const hv1 = new THREE.Vector3(), hv2 = new THREE.Vector3(), hv3 = new THREE.Vector3();
const hq1 = new THREE.Quaternion(), hq2 = new THREE.Quaternion(), hq3 = new THREE.Quaternion();
const hm1 = new THREE.Matrix4();

const worldPos = (o, v = new THREE.Vector3()) => o.getWorldPosition(v);
const worldQuat = (o, q = new THREE.Quaternion()) => o.getWorldQuaternion(q);

// The body's own frame: x = its left, y = up, z = forward. Measured from the shoulders and the spine.
function bodyFrame(b) {
  const up = worldPos(b.head).sub(worldPos(b.hips)).normalize();
  const across = worldPos(b.armL).sub(worldPos(b.armR)).normalize();
  const fwd = new THREE.Vector3().crossVectors(across, up).normalize();
  across.crossVectors(up, fwd).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, up, fwd));
}

// Everything the retargeting needs about a skeleton in its reference pose.
function skeletonInfo(root, bones) {
  root.updateMatrixWorld(true);
  const frame = bodyFrame(bones), inv = frame.clone().invert();
  const info = { root, bones, frame, inv, q: {}, dir: {} };
  for (const id in bones) {
    info.q[id] = inv.clone().multiply(worldQuat(bones[id]));
    const c = bones[BONE_CHILD[id]];
    if (c) info.dir[id] = worldPos(c).sub(worldPos(bones[id])).applyQuaternion(inv).normalize();
  }
  info.hipsPos = worldPos(bones.hips);
  info.legLen = worldPos(bones.hips).distanceTo(worldPos(bones.footL)) + worldPos(bones.footL).distanceTo(worldPos(bones.toeL)) * 0.2;
  return info;
}

// Bake one library clip onto a body: for every frame, each bone gets the same rotation (relative to the
// reference pose, in the body's own frame) as in the library, after lining up the bone directions.
// Bones are visited parents first, so each one's parent rotation is already known (no matrix updates needed).
function bakeClip(src, clip, dst, ids, fps = 30) {
  const n = Math.max(2, Math.round(clip.duration * fps) + 1);
  const B = ids.length;
  const out = { name: clip.name, duration: clip.duration, n, q: new Float32Array(n * B * 4), hips: new Float32Array(n * 3) };
  const mixer = new THREE.AnimationMixer(src.root);
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce); action.clampWhenFinished = true; action.play();
  if (!dst.plan) dst.plan = bakePlan(src, dst, ids);
  const { align, parentIdx, parentRest, srcRestInv, srcNodes } = dst.plan;
  const world = ids.map(() => new THREE.Quaternion());
  const sv = new THREE.Vector3(), ss = new THREE.Vector3();
  const scale = dst.legLen / src.legLen;
  const hipsParentInv = new THREE.Matrix4().copy(dst.bones.hips.parent.matrixWorld).invert();
  for (let f = 0; f < n; f++) {
    mixer.setTime(Math.min(clip.duration - 1e-4, (f / (n - 1)) * clip.duration));
    src.root.updateMatrixWorld(true);
    for (let i = 0; i < B; i++) {
      srcNodes[i].matrixWorld.decompose(sv, hq3, ss);
      // Library rotation now, relative to the library's reference, in body space ...
      hq1.copy(src.inv).multiply(hq3).multiply(srcRestInv[i]);
      // ... applied to the lined-up target bone, back in world space, then made local to its parent.
      hq1.multiply(align[i]).multiply(dst.q[ids[i]]).premultiply(dst.frame);
      world[i].copy(hq1);
      hq2.copy(parentIdx[i] >= 0 ? world[parentIdx[i]] : parentRest[i]).invert().multiply(hq1);
      out.q.set([hq2.x, hq2.y, hq2.z, hq2.w], (f * B + i) * 4);
    }
    // Hips movement (bob, crouch, falling down), scaled by leg length.
    sv.setFromMatrixPosition(src.bones.hips.matrixWorld).sub(src.hipsPos).applyQuaternion(src.inv).multiplyScalar(scale).applyQuaternion(dst.frame).add(dst.hipsPos);
    sv.applyMatrix4(hipsParentInv);
    out.hips.set([sv.x, sv.y, sv.z], f * 3);
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(src.root);
  return out;
}

// What stays the same for every clip baked onto one body.
function bakePlan(src, dst, ids) {
  const align = [], parentIdx = [], parentRest = [], srcRestInv = [], srcNodes = [];
  ids.forEach((id, i) => {
    let a = null;
    for (let k = id; k && !a; k = parentBoneId(k)) if (src.dir[k] && dst.dir[k]) a = new THREE.Quaternion().setFromUnitVectors(dst.dir[k], src.dir[k]);
    align.push(a || new THREE.Quaternion());
    const pi = ids.findIndex(other => dst.bones[other] === dst.bones[id].parent);
    parentIdx.push(pi);
    parentRest.push(worldQuat(dst.bones[id].parent));
    srcRestInv.push(src.q[id].clone().invert());
    srcNodes.push(src.bones[id]);
  });
  return { align, parentIdx, parentRest, srcRestInv, srcNodes };
}

function parentBoneId(id) {
  for (const k in BONE_CHILD) if (BONE_CHILD[k] === id) return k;
  return null;
}

// Size and shape of a body in its rest pose, measured on the skinned vertices.
function measureBody(root, bones) {
  root.updateMatrixWorld(true);
  let minY = Infinity, maxY = -Infinity;
  const v = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isSkinnedMesh || /Headwear/.test(o.material.name)) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 7) {
      v.fromBufferAttribute(pos, i);
      o.boneTransform(i, v);
      v.applyMatrix4(o.matrixWorld);
      minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
    }
  });
  const head = worldPos(bones.head), neck = worldPos(bones.neck);
  return { minY, height: maxY - minY, headTop: maxY, headBase: head.y, neckLen: head.distanceTo(neck) };
}

async function loadHumans() {
  if (!window.SF_ASSETS || !THREE.GLTFLoader || !SF_ASSETS.anims) { HUMANS.failed = true; return; }
  try {
    const lib = await parseGlb('anims');
    const libBones = findBones(lib.scene);
    const tpose = lib.animations.find(a => a.name === 'A_TPose');
    const m = new THREE.AnimationMixer(lib.scene);
    m.clipAction(tpose).play(); m.setTime(0);
    const src = skeletonInfo(lib.scene, libBones);
    m.stopAllAction();
    for (const [kind, key] of Object.entries(HUMAN_BASES)) {
      if (!SF_ASSETS[key]) continue;
      humanLog('parse ' + key);
      const g = await parseGlb(key);
      humanLog('bake ' + key);
      const bones = findBones(g.scene);
      const ids = HUMAN_BONES.map(b => b[0]).filter(id => bones[id] && libBones[id]);
      const dst = skeletonInfo(g.scene, bones);
      const base = { kind, scene: g.scene, ids, clips: {}, size: measureBody(g.scene, bones), frame: dst.frame, sockets: baseSockets(g.scene, bones, dst.frame) };
      for (const name of HUMAN_CLIPS) {
        const clip = lib.animations.find(a => a.name === name);
        if (clip) base.clips[name] = bakeClip(src, clip, dst, ids);
      }
      humanLog('materials ' + key);
      prepareBaseMaterials(base);
      if (kind === 'man') base.hair = { short: hairShell(base, 'short'), long: hairShell(base, 'long'), mohawk: hairShell(base, 'mohawk') };
      HUMANS.bases[kind] = base;
    }
    HUMANS.ready = Object.keys(HUMANS.bases).length > 0;
    HUMANS.version++;
  } catch (err) {
    console.warn('Realistic characters could not be loaded, using the classic ones.', err);
    HUMANS.failed = true;
  }
}

// ---------- Capes ----------
// Gathered at the shoulders, folds opening towards the hem; the vertex shader makes it hang, sway and stream.
const CAPE = { capeTime: { value: 0 }, capeRun: { value: 0 } };
const CAPE_MATS = {};
function capeGeometry() {
  return geo('realcape', () => {
    const nx = 22, ny = 16, g = new THREE.PlaneGeometry(1, 1, nx, ny), ps = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < ps.count; i++) {
      const u = uv.getX(i) * 2 - 1, t = 1 - uv.getY(i);
      const half = 0.21 + 0.15 * Math.sqrt(t) + 0.06 * t;              // width
      const wrap = u * (1.15 - 0.45 * t);                               // curls round the shoulders
      const fold = Math.cos(u * 10.5 + 0.6 * Math.sin(t * 2)) * (0.012 + 0.034 * t);
      ps.setXYZ(i, Math.sin(wrap) / Math.sin(1.15 - 0.45 * t) * half, -t * (1.12 + 0.05 * Math.cos(u * 3)), Math.cos(wrap) * -0.1 + 0.07 * u * u - fold - t * 0.06);
    }
    g.computeVertexNormals();
    return g;
  });
}
function capeMaterial(color) {
  if (CAPE_MATS[color]) return CAPE_MATS[color];
  const m = new THREE.MeshStandardMaterial({ color: sunBleached(new THREE.Color(color)), side: THREE.DoubleSide, roughness: 0.88 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, CAPE);
    sh.fragmentShader = 'varying vec3 vCape;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 wq = vCape.xy * vec2(210.0, 210.0); float wf = 1.0 - smoothstep(0.25, 0.8, max(fwidth(wq.x), fwidth(wq.y)));
      float wear = sin(vCape.x * 23.0 + sin(vCape.y * 9.0) * 1.7) * sin(vCape.y * 13.0 + sin(vCape.x * 11.0)) * 0.5;
      diffuseColor.rgb *= (1.0 + sin((wq.x + wq.y) * 3.1416) * 0.14 * wf + wear * 0.12) * mix(1.0, 0.66, smoothstep(0.62, 1.2, -vCape.y + wear * 0.12)); // dust and mud towards the hem`);
    sh.vertexShader = 'uniform float capeTime, capeRun; varying vec3 vCape;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position; vCape = position;
      float ct = clamp(-position.y / 1.15, 0.0, 1.0);
      float wave = sin(capeTime * (2.1 + capeRun * 7.0) - ct * 4.5 + position.x * 5.0);
      transformed.z -= pow(ct, 1.4) * (0.04 + capeRun * 0.62) + wave * ct * (0.028 + capeRun * 0.075);
      transformed.y += pow(ct, 2.0) * capeRun * 0.3;
      transformed.x += sin(capeTime * 1.3 - ct * 3.0) * ct * 0.03;`);
  };
  m.customProgramCacheKey = () => 'cape';
  return (CAPE_MATS[color] = m);
}

// ---------- Sockets: where hair, hats, weapons and capes attach ----------

// Each socket: the bone it follows, and its position and rotation relative to that bone.
// Hands: "grip" holds melee weapons (blade out past the thumb, along -Y), "point" holds guns (barrel along
// the fingers, -Y). The head socket sits at the centre of the skull, +Y up, +Z forward, like the classic heads.
function baseSockets(root, b, frame) {
  root.updateMatrixWorld(true);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(frame), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(frame);
  const left = new THREE.Vector3(1, 0, 0).applyQuaternion(frame);
  const sockets = {};
  const make = (bone, pos, x, y, z) => {
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    const local = bone.worldToLocal(pos.clone());
    const lq = worldQuat(bone).invert().multiply(q);
    return { bone: bone.name, pos: local, quat: lq };
  };
  const ortho = (y, z) => { const x = new THREE.Vector3().crossVectors(y, z).normalize(); return [x, y, new THREE.Vector3().crossVectors(x, y).normalize()]; };
  for (const s of ['R', 'L']) {
    const hand = worldPos(b['hand' + s]);
    const mid = b['middle' + s + '1'] ? worldPos(b['middle' + s + '1']) : hand.clone().add(worldPos(b['hand' + s]).sub(worldPos(b['foreArm' + s])).multiplyScalar(0.35));
    const palm = mid.distanceTo(hand);
    const fingers = mid.clone().sub(hand).normalize();
    const idx = b['index' + s + '1'], pin = b['pinky' + s + '1'] || b['ring' + s + '1'];
    let across = idx && pin ? worldPos(idx).sub(worldPos(pin)).normalize() : fwd.clone();
    across.sub(fingers.clone().multiplyScalar(across.dot(fingers))).normalize();
    const g = ortho(across.clone().negate(), fingers);
    // Handles lie in the hollow of the closed fist: just before the knuckles, on the palm's side (palms face down at rest).
    const palmN = new THREE.Vector3().crossVectors(fingers, across).normalize();
    if (palmN.dot(up) > 0) palmN.negate();
    const hollow = hand.clone().addScaledVector(fingers, palm * 0.86).addScaledVector(palmN, palm * 0.36);
    sockets['grip' + s] = make(b['hand' + s], hollow, ...g);
    sockets['grip' + s].fist = fistPose(b, s, fingers, across, palmN);
    sockets['grip' + s].handRest = b['hand' + s].quaternion.clone();
    const p = ortho(fingers.clone().negate(), across);
    sockets['point' + s] = make(b['hand' + s], hollow, ...p);
    const fore = worldPos(b['foreArm' + s]);
    const along = hand.clone().sub(fore).normalize();
    const out = (s === 'L' ? left : left.clone().negate());
    out.sub(along.clone().multiplyScalar(out.dot(along))).normalize();
    const z = new THREE.Vector3().crossVectors(out, along.clone().negate()).normalize();
    sockets['fore' + s] = make(b['foreArm' + s], fore, out, along.clone().negate(), z);
  }
  const head = worldPos(b.head);
  const size = measureBody(root, b);
  const top = size.headTop;
  const center = head.clone().addScaledVector(up, (top - head.y) * 0.48).addScaledVector(fwd, (top - head.y) * 0.08);
  sockets.head = make(b.head, center, left, up, fwd);
  sockets.head.radius = (top - head.y) * 0.56;
  sockets.chest = make(b.spine2, worldPos(b.spine2), left, up, fwd);
  sockets.chest.shoulderY = worldPos(b.armL).y - worldPos(b.spine2).y;
  return sockets;
}

// ---------- Hair ----------

// Hair that fits the head exactly: the scalp part of the head mesh, lifted off the skin (more on top, tapering
// to nothing at the hairline) and bent by the same bones. Styles: short, long (lower at the back), mohawk.
function hairShell(base, style) {
  let head = null;
  base.scene.traverse(o => { if (o.isSkinnedMesh && /Skin/.test(o.material.name) && !head) head = o; });
  if (!head || !head.geometry.index) return null;
  base.scene.updateMatrixWorld(true);
  const def = base.sockets.head, bone = base.scene.getObjectByName(def.bone);
  const centre = bone.localToWorld(def.pos.clone()), R = def.radius;
  const left = new THREE.Vector3(1, 0, 0).applyQuaternion(base.frame), up = new THREE.Vector3(0, 1, 0).applyQuaternion(base.frame), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(base.frame);
  const g = head.geometry, pos = g.attributes.position, nor = g.attributes.normal, idx = g.index.array;
  const perMetre = base.size.height / 1.8; // body units per metre
  const geoPerWorld = 1 / new THREE.Vector3().setFromMatrixScale(head.matrixWorld).x;
  const lift = new Float32Array(pos.count);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    head.boneTransform(i, v);
    v.applyMatrix4(head.matrixWorld).sub(centre).divideScalar(R);
    const x = v.dot(left), u = v.dot(up), f = v.dot(fwd);
    let edge, h;
    if (style === 'mohawk') { edge = Math.min(0.22 - Math.abs(x), u + 0.25 - 0.3 * f); h = 0.012 + 0.045 * clamp(u + 0.3, 0, 1); }
    else {
      const thr = (style === 'long' ? -0.25 : -0.08) + (style === 'long' ? 0.62 : 0.46) * f; // hairline: high at the brow, low at the nape
      edge = u - thr;
      if (Math.abs(x) > 0.68 && f > -0.45 && u < 0.32) edge = Math.min(edge, 0.32 - u - 0.4); // keep the ears free
      h = (style === 'long' ? 0.012 : 0.006) + 0.012 * clamp(u, 0, 1);
    }
    lift[i] = edge <= 0 ? -1 : h * Math.min(1, edge / 0.18) + 0.0015;
  }
  const keep = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    if (lift[a] > 0 || lift[b] > 0 || lift[c] > 0) keep.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) if (g.attributes[name]) out.setAttribute(name, g.attributes[name].clone());
  const op = out.attributes.position;
  for (let i = 0; i < op.count; i++) {
    const h = Math.max(0.0015, lift[i]) * perMetre * geoPerWorld;
    op.setXYZ(i, op.getX(i) + nor.getX(i) * h, op.getY(i) + nor.getY(i) * h, op.getZ(i) + nor.getZ(i) * h);
  }
  out.setIndex(keep);
  out.computeVertexNormals();
  return { geometry: out, headName: head.name };
}

function hairMaterial(color) {
  const k = 'hair' + color;
  if (!TINTED.has(k)) {
    const m = mat(color, { tex: 'bark', rough: 0.5 }); // the bark streaks read as strands
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    TINTED.set(k, m);
  }
  return TINTED.get(k);
}

// Put a hair shell on one person, bound to their own skeleton.
function addHairShell(base, body, style, color) {
  const shell = base.hair && base.hair[style];
  if (!shell) return null;
  const head = body.getObjectByName(shell.headName);
  if (!head || !head.isSkinnedMesh) return null;
  const hair = new THREE.SkinnedMesh(shell.geometry, hairMaterial(color));
  hair.bind(head.skeleton, head.bindMatrix);
  hair.castShadow = true;
  hair.frustumCulled = false;
  head.parent.add(hair);
  hair.position.copy(head.position); hair.quaternion.copy(head.quaternion); hair.scale.copy(head.scale);
  return hair;
}

// Ponytails, buns, braids and spikes on top of the hair shell (in head-socket units, like the classic heads).
function addHairExtras(head, style, color) {
  const m = mat(color, { tex: 'bark', rough: 0.5 });
  if (style === 'long') { const h = mesh(capsule(0.07, 0.2), m, 0, -0.16, -0.1, head); h.scale.set(1.6, 1, 0.55); }
  if (style === 'ponytail') {
    mesh(sphere(0.04, 10, 8), m, 0, 0.02, -0.13, head);
    const t = mesh(capsule(0.032, 0.22), m, 0, -0.13, -0.16, head);
    t.rotation.x = 0.25;
  }
  if (style === 'bun') mesh(sphere(0.055, 12, 10), m, 0, 0.1, -0.12, head);
  if (style === 'braids') for (const sd of [-1, 1]) { const b = mesh(capsule(0.022, 0.24), m, sd * 0.1, -0.17, -0.04, head); b.rotation.z = sd * 0.08; }
  if (style === 'spiky') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const c = mesh(cone(0.03, 0.1, 5), m, Math.cos(a) * 0.06, 0.13, Math.sin(a) * 0.06 - 0.02, head);
      c.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
    }
  }
}

// ---------- Materials: skin tones and clothes colours ----------

function textureCanvas(tex) {
  const img = tex.image;
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  return { c, x, data: x.getImageData(0, 0, c.width, c.height) };
}

function canvasTexture(c, like) {
  const t = new THREE.CanvasTexture(c);
  t.flipY = like.flipY; t.wrapS = like.wrapS; t.wrapT = like.wrapT;
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return t;
}

// Average colour (linear) of a texture, ignoring transparent pixels.
function averageColor(data) {
  let r = 0, g = 0, b = 0, n = 0;
  const d = data.data;
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] < 128) continue;
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
  }
  return new THREE.Color().setRGB(r / n / 255, g / n / 255, b / n / 255).convertSRGBToLinear();
}

// A grey copy of a texture (same detail, average brightness about 0.8) so any colour can be multiplied on.
function greyTexture(tex, mean = 205) {
  const ck = 'grey' + mean;
  if (tex.userData[ck]) return tex.userData[ck];
  const { c, x, data } = textureCanvas(tex);
  const d = data.data;
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; d[i] = l; n++; sum += l; }
  const k = mean / Math.max(1, sum / n);
  for (let i = 0; i < d.length; i += 4) { const l = Math.min(255, d[i] * k); d[i] = d[i + 1] = d[i + 2] = l; }
  x.putImageData(data, 0, 0);
  return (tex.userData[ck] = canvasTexture(c, tex));
}

function prepareBaseMaterials(base) {
  base.scene.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    const m = o.material;
    if (m.map) m.map.anisotropy = 4;
    if (base.kind === 'man' && /Skin|Body/.test(m.name) && m.map && !m.userData.skinAvg) m.userData.skinAvg = averageColor(textureCanvas(m.map).data);
  });
  if (base.kind === 'woman') base.palette = analyseWomanTexture(base);
}

// Michelle has one texture for skin, top, trousers and hair. Sort its pixels by colour once, so each
// avatar can repaint them: skin (brown), hair (near black), top (grey), trousers (yellow).
function analyseWomanTexture(base) {
  let tex = null;
  base.scene.traverse(o => { if (o.isMesh && o.material.map) tex = o.material.map; });
  if (!tex) return null;
  const { c, data } = textureCanvas(tex);
  const d = data.data, cls = new Uint8Array(d.length / 4);
  const hsv = new THREE.Color();
  const hsl = {};
  const sums = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    hsv.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
    hsv.getHSL(hsl);
    const h = hsl.h * 360, s = hsl.s, l = hsl.l;
    let k = 0;
    if (l < 0.17 && s < 0.35) k = 2; // hair
    else if (h >= 38 && h <= 70 && s > 0.45 && l > 0.3) k = 4; // yellow trousers
    else if (h >= 5 && h <= 40 && s > 0.2 && l < 0.55) k = 1; // skin
    else if (s < 0.15 && l >= 0.17 && l < 0.75) k = 3; // grey top
    cls[p] = k;
    const sm = sums[k]; sm[0] += d[i]; sm[1] += d[i + 1]; sm[2] += d[i + 2]; sm[3]++;
  }
  const avg = sums.map(s => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : [128, 128, 128]);
  return { tex, w: c.width, h: c.height, src: new Uint8ClampedArray(d), cls, avg };
}

const TINTED = new Map();

function hexRgb(hex) { const c = new THREE.Color(hex); return [c.r * 255, c.g * 255, c.b * 255]; }

// Repaint Michelle's texture for one avatar (cached per colour combination).
function womanTexture(base, o) {
  const pal = base.palette;
  const key = ['w', o.skin, o.shirt, o.pants, o.hairColor].join(',');
  if (TINTED.has(key)) return TINTED.get(key);
  const c = document.createElement('canvas');
  c.width = pal.w; c.height = pal.h;
  const x = c.getContext('2d', { willReadFrequently: true });
  const img = x.createImageData(pal.w, pal.h);
  const d = img.data, s = pal.src;
  const tone = skinTone(o.skin || '#8a5634').convertLinearToSRGB();
  const targets = [null, [tone.r * 255, tone.g * 255, tone.b * 255], hexRgb(o.hairColor || '#1d1a17'), hexRgb(o.shirt || '#808080'), hexRgb(o.pants || '#3a3028')];
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const k = pal.cls[p];
    d[i + 3] = s[i + 3];
    if (!k) { d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; continue; }
    const a = pal.avg[k], t = targets[k];
    if (k === 1) {
      // Skin keeps its own shading: scale each channel from the original tone to the new one.
      for (let j = 0; j < 3; j++) d[i + j] = s[i + j] * (t[j] / Math.max(1, a[j]));
    } else {
      const l = (0.3 * s[i] + 0.59 * s[i + 1] + 0.11 * s[i + 2]) / Math.max(1, 0.3 * a[0] + 0.59 * a[1] + 0.11 * a[2]);
      const lift = k === 2 ? 0.35 + 0.75 * l : l; // hair keeps its curls whatever the colour
      for (let j = 0; j < 3; j++) d[i + j] = t[j] * lift;
    }
  }
  x.putImageData(img, 0, 0);
  const t = canvasTexture(c, pal.tex);
  TINTED.set(key, t);
  return t;
}

// Clone a material with a new colour (and optionally a grey map so the colour shows), cached per key.
function tintedMaterial(m, key, apply) {
  const k = m.uuid + key;
  if (!TINTED.has(k)) { const c = m.clone(); apply(c); TINTED.set(k, c); }
  return TINTED.get(k);
}

// Skin colour to paint (linear). Very dark tones are lifted a little, so under the game's light they look
// like the swatch you picked, deep brown, and not like black plastic.
function skinTone(hex) {
  const c = new THREE.Color(hex);
  const m = Math.max(c.r, c.g, c.b, 0.01);
  return c.multiplyScalar((0.12 + 0.88 * m) / m).convertSRGBToLinear();
}

function skinColorFor(base, m, skin) {
  // The texture's own tone becomes the chosen tone.
  const want = skinTone(skin);
  const avg = m.userData.skinAvg || new THREE.Color(0.6, 0.45, 0.38);
  return new THREE.Color(want.r / avg.r, want.g / avg.g, want.b / avg.b);
}

// Clothes: a weave you see from close by, seams and wear from a little further, and colours that have seen some sun.
const sunBleached = c => { const h = {}; c.getHSL(h); return c.setHSL(h.h, h.s * 0.74, h.l * 0.86); };
function wovenCloth(m, hex, threads) {
  sunBleached(m.color.set(hex));
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 wq = vUv * ${threads.toFixed(1)}; float wf = 1.0 - smoothstep(0.25, 0.8, max(fwidth(wq.x), fwidth(wq.y)));
      float twill = sin((wq.x + wq.y) * 6.283) * 0.6 + sin((wq.x - wq.y * 0.5) * 12.566) * 0.4;
      vec2 wn = vUv * 17.0; float wear = sin(wn.x * 1.7 + sin(wn.y * 2.3)) * sin(wn.y * 1.9 + sin(wn.x * 1.3)) * 0.5 + sin(wn.x * 5.1 + wn.y * 3.7) * 0.18;
      diffuseColor.rgb *= 1.0 + twill * 0.17 * wf + wear * 0.13;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * 1.12, 0.12 + 0.12 * wear);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      roughnessFactor = clamp(roughnessFactor + twill * 0.1 * wf - wear * 0.08, 0.5, 1.0);');
  };
  m.customProgramCacheKey = () => 'woven' + threads;
}

function dressHuman(base, model, o) {
  const accent = o.accent && o.accent !== 'none' ? o.accent : null;
  model.traverse(obj => {
    if (!obj.isMesh) return;
    const m = obj.material, n = m.name;
    if (base.kind === 'man') {
      if (/Skin|Body/.test(n)) obj.material = tintedMaterial(m, 'skin' + o.skin, c => { c.color.copy(skinColorFor(base, m, o.skin || '#c68a5c')); c.roughness = 0.66; c.envMapIntensity = 0.35; });
      else if (/Headwear/.test(n)) obj.visible = false;
      else if (/Beard/.test(n)) {
        obj.visible = o.beard === 'short' || o.beard === 'long' || o.beard === 'stubble';
        const stubble = o.beard === 'stubble';
        obj.material = tintedMaterial(m, 'beard' + o.hairColor + stubble, c => { c.color.set(o.hairColor || '#2a1a10'); if (stubble) { c.transparent = true; c.opacity = 0.45; } });
      } else if (/Outfit_Top/.test(n)) obj.material = tintedMaterial(m, 'top' + o.shirt, c => { if (c.map) c.map = greyTexture(m.map); wovenCloth(c, o.shirt || '#3b6fd1', 230); c.roughness = 0.88; });
      else if (/Outfit_Bottom/.test(n)) obj.material = tintedMaterial(m, 'bottom' + o.pants, c => { if (c.map) c.map = greyTexture(m.map); wovenCloth(c, o.pants || '#3a3028', 200); c.roughness = 0.9; });
      else if (/Footwear/.test(n)) obj.material = tintedMaterial(m, 'boots', c => { if (c.map) c.map = greyTexture(m.map); c.color.set('#2a2420'); c.roughness = 0.55; });
    } else if (base.kind === 'woman' && base.palette) {
      obj.material = tintedMaterial(m, 'w' + [o.skin, o.shirt, o.pants, o.hairColor].join(), c => {
        // Her gloss map is not a metal map: she is not made of metal.
        c.map = womanTexture(base, o); c.metalnessMap = null; c.roughnessMap = null; c.metalness = 0; c.roughness = 0.66; c.envMapIntensity = 0.45;
      });
    } else if (base.kind === 'trooper') {
      if (/Visor/.test(n)) obj.material = tintedMaterial(m, 'visor' + accent, c => { c.emissive = new THREE.Color(accent || '#ff3a2a'); c.emissiveIntensity = 0.55; c.metalness = 0.6; c.roughness = 0.15; });
      else obj.material = tintedMaterial(m, 'armor' + (o.armor || o.shirt), c => {
        if (c.map) c.map = greyTexture(m.map, 150);
        c.color.set(o.armor || o.shirt || '#5a5a66'); c.metalness = 0.1; c.roughness = 0.6; c.envMapIntensity = 0.5;
      });
    }
  });
}

// ---------- Making a person ----------

// Which body fits a character description, or null for creatures, robots and skeletons (they stay hand-built).
function humanFigure(o) {
  if (!HUMANS.ready || o.robot || o.skeleton || o.golem || o.fur || o.snout || o.horns || o.tusks || o.armsForward || o.hat === 'mushroom' || o.ears) return null;
  if (o.glowEyes && !o.figure) return null; // glowing-eyed beings (shades, the Void) stay unearthly
  const has = k => HUMANS.bases[k] ? k : null;
  if (o.figure === 'trooper' || o.suit === 'armor' || ['visor', 'spacehelm', 'crownhelm', 'helmet'].includes(o.hat) && !o.figure) return has('trooper') || has('man');
  if (o.figure) return has(o.figure) || has('man');
  return (Math.random() < 0.3 && has('woman')) || has('man');
}

function makeRealHuman(o, figure) {
  const base = HUMANS.bases[figure];
  const s = o.scale || 1;
  const root = new THREE.Group();
  const bulk = new THREE.Group(); // wider or slimmer, without changing height
  const fit = new THREE.Group();  // faces +Z and is 1.8 m tall
  root.add(bulk); bulk.add(fit);
  const b = Math.min(1.35, o.bulk || 1);
  bulk.scale.set(Math.sqrt(b), 1, Math.sqrt(b));
  const body = THREE.SkeletonUtils.clone(base.scene);
  fit.add(body);
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(base.frame);
  fit.rotation.y = -Math.atan2(f.x, f.z);
  const k = (1.8 * s) / base.size.height;
  fit.scale.setScalar(k);
  fit.position.y = -base.size.minY * k;
  dressHuman(base, body, o);

  const bones = findBones(body);
  root.updateMatrixWorld(true);
  const sockets = {};
  for (const [name, def] of Object.entries(base.sockets)) {
    const bone = body.getObjectByName(def.bone);
    const sk = new THREE.Group();
    sk.position.copy(def.pos);
    sk.quaternion.copy(def.quat);
    bone.add(sk);
    // Sockets measure in metres like the rest of the game, whatever the body's own units are.
    bone.updateMatrixWorld(true);
    const ws = new THREE.Vector3().setFromMatrixScale(bone.matrixWorld).x;
    sk.scale.setScalar(s / ws);
    sockets[name] = sk;
  }
  const head = sockets.head;
  head.scale.multiplyScalar(base.sockets.head.radius * k / s / HEAD_R);
  const style = o.hair || 'short';
  const covered = ['hood', 'spacehelm', 'helmet', 'crownhelm', 'viking', 'horned', 'bandana', 'pirate', 'wizard'].includes(o.hat);
  if (figure === 'man' && style !== 'bald') {
    addHairShell(base, body, style === 'long' ? 'long' : style === 'mohawk' ? 'mohawk' : 'short', o.hairColor || '#2a1a10');
    if (!covered || style === 'long' || style === 'ponytail' || style === 'braids') addHairExtras(head, style, o.hairColor || '#2a1a10');
  }
  if (figure !== 'trooper') {
    if (figure === 'man' && o.beard === 'long') { const bm = mat(o.hairColor || '#4a2f1b', { tex: 'bark', rough: 0.7 }); const lb = mesh(cone(0.06, 0.16, 14), bm, 0, -0.2, 0.07, head); lb.rotation.x = Math.PI; }
    if (o.mask) { const mk = mesh(dome(HEAD_R + 0.012, 0.3, 20), mat('#2a2a2a', { rough: 0.7, tex: 'cloth' }), 0, -0.03, 0.02, head); mk.rotation.x = 2.0; }
    addHat(head, o.hat, o.hatColor || '#5a4a3a', o);
  }
  if (o.glowEyes) for (const g of [-1, 1]) mesh(sphere(0.012, 8, 6), neon(o.eyes), g * 0.04, 0.022, 0.118, head).scale.set(1.4, 0.8, 0.6);
  if (o.cape) {
    const cape = mesh(capeGeometry(), capeMaterial(o.cape), 0, base.sockets.chest.shoulderY * k / s, -0.1, sockets.chest);
    cape.frustumCulled = false;
    cape.castShadow = true;
  }
  const grip = new THREE.Group(); // classic enemy weapons point along +Z
  grip.rotation.x = Math.PI / 2;
  const held = o.staff ? 'staff' : o.weapon && o.weapon !== 'none' ? o.weapon : null;
  if (held === 'gun' || held === 'bow') { sockets.pointR.add(grip); grip.position.z = 0.07; } // barrels follow the pointing hand
  else sockets.gripR.add(grip);
  if (held === 'gun') mesh(box(0.05, 0.15, 0.06), metalMat('#1c1c22'), 0, -0.07, 0, grip);
  if (held === 'staff') { const st = new THREE.Group(); st.rotation.x = Math.PI / 2; st.position.set(0, 0.05, -0.32); grip.add(st); addHeldWeapon(st, 'staff', o.staff ? { staffGlow: '#ffd27a' } : o); }
  else if (held) addHeldWeapon(grip, held, o);
  if (o.shield) {
    const sh = mesh(cyl(0.24, 0.24, 0.04, 20), metalMat(o.shield, 0.45), 0.07, -0.14, 0.03, sockets.foreL);
    sh.rotation.z = Math.PI / 2;
    mesh(sphere(0.045, 8, 6), o.accent ? neon(o.accent) : metalMat('#c8ccd0'), 0.1, -0.14, 0.03, sockets.foreL);
  }
  root.userData = {
    kind: 'human', figure, base, bones: base.ids.map(id => bones[id]), hipsBone: bones.hips,
    hands: [sockets.gripR, sockets.gripL], points: [sockets.pointR, sockets.pointL], elbows: [sockets.foreR, sockets.foreL],
    held: held ? grip : null, gunHeld: held === 'gun', longHeld: held === 'staff' || held === 'spear' ? held : null,
    head, chest: sockets.chest, height: 2.0 * s, scale: s, seed: Math.random() * 10,
    gun: o.weapon === 'gun' || o.weapon === 'bow', caster: !!(o.staff || o.weapon === 'staff'),
    anim: { base: null, t: 0, prev: null, prevT: 0, fade: 0, upper: null, upperT: 0, upperW: 0, lastT: null, speed: 0 },
    pose: new Float32Array(base.ids.length * 4), pose2: new Float32Array(base.ids.length * 4),
    hips: new THREE.Vector3(), hips2: new THREE.Vector3(),
    upperMask: base.ids.map(id => UPPER_RE.test(id)),
  };
  return root;
}

// ---------- Playing animations ----------

// Read one clip at time t (seconds) into a pose buffer: quaternions per bone, plus the hips position.
function samplePose(clip, t, loop, q, hips) {
  const d = clip.duration;
  let x = loop ? ((t % d) + d) % d : clamp(t, 0, d);
  const f = (x / d) * (clip.n - 1);
  const i0 = Math.min(clip.n - 1, Math.floor(f)), i1 = Math.min(clip.n - 1, i0 + 1), a = f - i0;
  const B = q.length / 4, s = clip.q;
  for (let b = 0; b < B; b++) {
    const o0 = (i0 * B + b) * 4, o1 = (i1 * B + b) * 4, o = b * 4;
    let dot = s[o0] * s[o1] + s[o0 + 1] * s[o1 + 1] + s[o0 + 2] * s[o1 + 2] + s[o0 + 3] * s[o1 + 3];
    const sg = dot < 0 ? -1 : 1;
    for (let j = 0; j < 4; j++) q[o + j] = s[o0 + j] * (1 - a) + s[o1 + j] * a * sg;
  }
  hips.set(clip.hips[i0 * 3] * (1 - a) + clip.hips[i1 * 3] * a, clip.hips[i0 * 3 + 1] * (1 - a) + clip.hips[i1 * 3 + 1] * a, clip.hips[i0 * 3 + 2] * (1 - a) + clip.hips[i1 * 3 + 2] * a);
}

// Blend pose b into pose a with weight w (only the masked bones when a mask is given).
function blendPose(a, b, w, mask) {
  if (w <= 0) return;
  for (let i = 0; i < a.length; i += 4) {
    if (mask && !mask[i / 4]) continue;
    const dot = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3];
    const sg = dot < 0 ? -1 : 1;
    for (let j = 0; j < 4; j++) a[i + j] = a[i + j] * (1 - w) + b[i + j] * w * sg;
  }
}

// Drive a person for this frame. st: { speed (m/s), clip (a full-body clip to force, e.g. driving or swimming),
// once (true if that clip plays one time), upper (upper-body clip), upperT (its time, or -1 to loop), upperW }.
function animateHuman(model, st, time) {
  const u = model.userData, a = u.anim, base = u.base;
  const dt = a.lastT === null ? 0 : clamp(time - a.lastT, 0, 0.1);
  a.lastT = time;
  const sc = u.scale || 1;
  let name = st.clip, rate = 1;
  if (!name) {
    const v = st.speed / sc;
    if (v < 0.35) name = st.idle || 'Idle_Loop';
    else if (v < 2.3) { name = 'Walk_Loop'; rate = v / GAIT.Walk_Loop; }
    else if (v < 4.6) { name = 'Jog_Fwd_Loop'; rate = v / GAIT.Jog_Fwd_Loop; }
    else { name = 'Sprint_Loop'; rate = v / GAIT.Sprint_Loop; }
  } else if (GAIT[name]) rate = Math.max(0.6, st.speed / sc / GAIT[name]);
  const clip = base.clips[name] || base.clips.Idle_Loop;
  if (a.base !== clip) {
    // Cross-fade; walk cycles keep their step phase so the feet don't skip.
    const keepPhase = a.base && GAIT[a.base.name] && GAIT[clip.name];
    a.prev = a.base; a.prevT = a.t; a.fade = a.base ? 1 : 0;
    a.t = keepPhase ? ((a.t / a.base.duration) % 1) * clip.duration : 0;
    a.base = clip;
  }
  a.t += dt * clamp(rate, 0.5, 1.8);
  if (st.clipT !== undefined) a.t = clamp(st.clipT, 0, 1) * clip.duration;
  const once = st.once || ONCE_CLIPS.has(clip.name);
  samplePose(clip, a.t, !once, u.pose, u.hips);
  if (a.prev && a.fade > 0) {
    a.prevT += dt;
    samplePose(a.prev, a.prevT, !ONCE_CLIPS.has(a.prev.name), u.pose2, u.hips2);
    blendPose(u.pose, u.pose2, a.fade);
    u.hips.lerp(u.hips2, a.fade);
    a.fade = Math.max(0, a.fade - dt / 0.18);
  }
  // Upper body: aiming, attacks, gestures.
  const target = st.upper ? base.clips[st.upper] : null;
  if (target && a.upper !== target) { if (a.upperW < 0.05) a.upperT = 0; a.upper = target; }
  a.upperW += ((target ? st.upperW ?? 1 : 0) - a.upperW) * Math.min(1, dt * 14);
  if (a.upper && a.upperW > 0.01) {
    const t = st.upperT >= 0 && target ? st.upperT * a.upper.duration : (a.upperT += dt);
    samplePose(a.upper, t, st.upperT < 0, u.pose2, u.hips2);
    blendPose(u.pose, u.pose2, Math.min(1, a.upperW), u.upperMask);
  }
  const q = u.pose;
  u.bones.forEach((b, i) => b.quaternion.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]).normalize());
  u.hipsBone.position.copy(u.hips);
}

// Speed of a model over the ground (m/s), smoothed, from how far it moved since the last frame.
function modelSpeed(model, time) {
  const u = model.userData;
  const p = model.position;
  if (u.spT !== undefined && time > u.spT) {
    const v = Math.hypot(p.x - u.spX, p.z - u.spZ) / (time - u.spT);
    u.speedM = (u.speedM || 0) * 0.75 + Math.min(12, v) * 0.25;
  }
  u.spT = time; u.spX = p.x; u.spZ = p.z;
  return u.speedM || 0;
}

// Enemies and townsfolk. attack: 1 at the start of an attack swing, down to 0.
function animatePerson(model, attack, time, extra = {}) {
  const u = model.userData;
  const speed = extra.speed ?? modelSpeed(model, time);
  const st = { speed, idle: extra.idle };
  if (extra.dead) { st.clip = 'Death01'; st.once = true; }
  else if (extra.swim) st.clip = speed > 0.3 ? 'Swim_Fwd_Loop' : 'Swim_Idle_Loop';
  if (!extra.dead && u.gun) { st.upper = attack > 0 ? 'Pistol_Shoot' : 'Pistol_Aim_Neutral'; st.upperT = attack > 0 ? 1 - attack : -1; }
  else if (!extra.dead && attack > 0) { st.upper = u.caster ? 'Spell_Simple_Shoot' : 'Sword_Attack'; st.upperT = 0.15 + (1 - attack) * 0.6; }
  if (!extra.dead && extra.wind > 0 && !u.gun) { st.upper = u.caster ? 'Spell_Simple_Shoot' : 'Sword_Attack'; st.upperT = 0.04 + extra.wind * 0.2; } // weapon raised
  if (extra.hurt && !st.upper) { st.upper = 'Hit_Chest'; st.upperT = -1; st.upperW = 0.7; }
  animateHuman(model, st, time);
  if (u.held && !extra.dead) holdEnemyWeapon(model, attack > 0 || extra.wind > 0);
}

loadHumans();
