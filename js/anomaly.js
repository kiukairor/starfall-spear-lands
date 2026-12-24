// Things in the wrong age. Every world of this story lives in its own time, and so does everything you carry. Hold something in
// an age that has not invented it yet and people notice, and somewhere near your ship the air cracks a little. What nobody there
// could do with their own tools, that same thing can. Nothing here ever punishes, and nothing here is ever needed.
//   prog.anom = { on, date, said, cracks: { planet: 0..3 }, n: { planet: notices }, uses, landed, mute }

const ERA = { pyra: 0, verdant: 1, kesh: 2, nocturne: 3, haven: 4, glacius: 5 };
const AGE_NAME = { pyra: 'the First Fire', verdant: 'the Green Age', kesh: 'the Sun Age', nocturne: 'the Long Night', haven: 'the Homestead', glacius: 'the Bright Age' };
// Which age made it. What is not listed has been round the circle and belongs everywhere.
const MADE_IN = {
  void_spear: 0, magma_cleaver: 0, inferno_shotgun: 0, star_cannon: 0, war_axe: 2, venom_needler: 1, solar_lance: 2, sun_bow: 2, shadow_edge: 3, long_rifle: 3, titan_maul: 3,
  scrap_spear: 4, pulse_spear: 4, energy_blade: 4, pulse_blaster: 4, scatter_gun: 4, ion_pike: 4, ion_repeater: 4,
  twin_sabers: 5, cryo_lance: 5, arc_trident: 5, plasma_katana: 5, gravity_hammer: 5, frost_carbine: 5, shock_pistol: 5, rail_gun: 5, plasma_launcher: 5,
};
const GADGET_ERA = { frag_grenade: 4, nano_heal: 4, combat_drone: 5, energy_shield: 5, gravity_pulse: 5 };
const RIFT_NEEDS = {
  cold: id => id === 'cryo_lance' || id === 'frost_carbine', fire: id => id === 'magma_cleaver' || id === 'inferno_shotgun',
  light: id => ['energy_blade', 'plasma_katana', 'twin_sabers', 'solar_lance', 'sun_bow', 'dawnbreaker', 'first_light', 'shadow_edge'].includes(id),
  spark: id => ['shock_pistol', 'arc_trident', 'ion_pike', 'ion_repeater'].includes(id) || typeof buddyHere === 'function' && buddyHere(),
  zap: () => !!zapWith(), // only a friend will do
  newer: id => (MADE_IN[id] ?? -1) > ERA[G.planet.id], older: id => MADE_IN[id] !== undefined && MADE_IN[id] < ERA[G.planet.id],
};
CHARACTERS.docent = { name: 'Docent', title: 'Hall of Old Things', color: '#e8d8a8', icon: '🏛' };

// [what is in the hand, who, line]. A weapon, a class ('gun', 'glow', 'cold'), 'used:gadget', 'fire', or 'any'. The first that fits and was not said.
const isGlow = id => ['energy_blade', 'plasma_katana', 'twin_sabers', 'solar_lance'].includes(id);
const NOTICES = {
  glacius: [
    ['scrap_spear', 'brann', 'Is that a spear? My grandmother had one. On the wall.'], ['scrap_spear', 'oren', 'Do not sell that. Promise me. Lend it to me for an hour instead.'], ['pulse_spear', 'hero', 'Everybody is smiling at my spear.'],
    ['pulse_blaster', 'brann', 'That would not pass inspection, friend. It would not have passed in my grandfather\'s day.'], ['ion_repeater', 'aria', 'Tobi\'s blaster is in their history books, {name}. Under "accidents".'],
    ['energy_blade', 'aria', 'They have one of those on a cake stand, {name}. For cakes.'], ['ion_pike', 'brann', 'We hang the washing on those.'], ['scatter_gun', 'brann', 'A farm gun. Lovely. Which end is the dangerous one? Both. I see.'],
    ['used:frag_grenade', 'aria', 'They heard that three domes away. Nobody here has heard a bang in a century.'], ['war_axe', 'oren', 'Stone and bronze. Actual bronze. May I lick it? Scientifically.'], ['sun_bow', 'hero', 'I think I am the museum.'], ['long_rifle', 'brann', 'Does it need feeding?'], ['era0', 'oren', 'That is in our oldest story. It was bigger in the story.'],
  ],
  haven: [
    ['cold', 'mira', 'Frost in the bean rows, in summer. {name}. A word.'], ['any', 'hero', 'It hums. Nothing on Haven hums on purpose.'], ['any', 'aria', 'That will not be built for two hundred and sixty-four years. Tobi is going to ask to open it.'], ['any', 'tobi', 'Is that from the ice place? Can I open it? I will put it back together. Mostly.'],
    ['any', 'mira', 'That is not from here. Keep it out of the soup pot and we will say no more.'], ['used:combat_drone', 'tobi', 'It flies! By itself! I am not jealous. I am a bit jealous.'], ['used:gravity_pulse', 'mira', 'The soup moved, {name}. All of it. To the left.'],
  ],
  verdant: [
    ['cold', 'nalu', 'You carry winter in a stick. The forest has no word for winter.'], ['glow', 'kiri', 'Your knife is on fire. You know that? Good.'], ['rail_gun', 'aria', 'A rail gun, among people who have not met the wheel. Subtle, {name}.'], ['gun', 'kiri', 'It shouts, and things fall down. I do not like it. Do it again.'],
    ['scrap_spear', 'nalu', 'Stone that bends and does not break. Keep it away from the young ones. They will want one.'], ['used:combat_drone', 'nalu', 'Your bird has no feathers and no manners.'], ['used:nano_heal', 'nalu', 'You healed with no leaves. Teach me. No. Do not teach me.'], ['any', 'hero', 'Nobody here has ever seen metal.'],
  ],
  kesh: [
    ['cold', 'aria', 'Three people just fainted. Cold is a rumour here, {name}.'], ['glow', 'zara', 'A sword with no sword in it. I could sell a hundred. Do not tell me how it works. I prefer the mystery, and so does the price.'], ['long_rifle', 'zara', 'From the lantern people? Wrong by three thousand years, dear. Still wrong.'], ['gun', 'zara', 'Lovely. Loud. Mine cost less. Come and see me.'],
    ['used:combat_drone', 'hero', 'The priests are bowing to my drone.'], ['used:energy_shield', 'aria', 'You are glowing. They have started writing it down. Please stop glowing.'], ['any', 'hero', 'I should maybe not wave this about.'],
  ],
  nocturne: [
    ['glow', 'ves', 'Your sword makes its own daylight. Put it out, please. People will expect a morning.'], ['glow', 'lio', 'Is that a star? Can I hold the star?'], ['scatter_gun', 'aria', 'The vampires have never met a farm gun. They are forming opinions.'], ['gun', 'ves', 'Thunder, indoors. In my day we had the decency to use a bell.'],
    ['used:combat_drone', 'lio', 'A lantern that follows you! Does it know its way home?'], ['any', 'hero', 'It is the brightest thing for nine hundred years.'],
  ],
};
const NOTICE_NEW = [['hero', 'Nobody here has ever seen one of these.'], ['aria', 'They are staring at your hand, {name}, not at you.'], ['hero', 'I should maybe not wave this about.'], ['aria', 'That will not be invented here for a very long time, {name}.'], ['aria', 'Small things in the wrong place. I have a feeling about small things.']];
const NOTICE_OLD = [['hero', 'I think I am the museum.'], ['aria', 'To them, {name}, that is what a stone axe is to you.']];
const CRACK_LINES = { 1: 'Something has opened by the ship, {name}. Thin, and very bright. Go and look at it.', 2: 'The crack by the ship is a hand wide now. I can see weather in it. Not ours.', 3: 'It is as wide as a door, {name}. I will stop pointing at it. You know.' };

// Put your hand into a crack and see what the other side gives you: one thing for every width.
const REACH = {
  glacius: [['An egg. Boiled, still warm. Somebody on Haven is now one egg short.', 'heal'], ['Somebody on the other side takes your hand and shakes it. Firmly.', 60], ['Your own left sock. It has been missing since Tuesday.', 'vigor']],
  haven: [['A tram ticket. Line 4, Harbour to Old Town, valid yesterday, two hundred and sixty-four years from now.', 60], ['A warm can. SOUP-STYLE DRINK. It thanks you for choosing it.', 'heal'], ['A snowball. Somebody over there is laughing.', 'vigor']],
  verdant: [['A very small screwdriver. It is switched on.', 90], ['A bean. It is from Mira\'s garden. It has Mira\'s handwriting on it.', 'heal'], ['A bell, no bigger than a nut. The forest goes quiet to listen.', 'vigor']],
  kesh: [['A handful of snow. By the time you have shown it to anybody, it is a handful of water.', 'heal'], ['A lantern, lit. There is a tug on the other side. You let go. It seems polite.', 120], ['A leaf as big as a door, still wet with rain.', 'vigor']],
  nocturne: [['Sunlight. Only a handful. It runs out between your fingers.', 'heal'], ['Sand. Then more sand. Then, faintly, somebody trying to sell you the sand.', 150], ['An apple with one bite taken out of it. It is a very good apple.', 'vigor']],
};

// Things only a stranger to this age can do. x, z in metres; needs: see RIFT_NEEDS.
const RIFTS = {
  glacius: [
    { id: 'g_stop', x: 27, z: 41, needs: 'fire', name: 'Somebody Under the Ice', when: () => stepPast('g_colossus'), hint: 'Something is stopped in there. It would take a fire older than this ice.', verb: 'melt a window', color: '#ffb060', gain: 'vigor', text: 'Stopped in the middle of a step, far down: somebody with a spear. The face is turned away.' },
  ],
  haven: [
    { id: 'h_pond', x: 27.2, z: 47.4, needs: 'cold', name: 'The Dry Shelf', hint: 'There is something on the bottom of this pond. If only it would hold still.', verb: 'freeze the pond', color: '#bfeaff', gain: 120, text: 'The whole pond stops with a crack. Under it, on a shelf of clay: a purse, and a wrench with a T scratched on it.', flag: 'wrench' },
    { id: 'h_stone', x: 34.6, z: 55.4, needs: 'newer', name: 'The Stone Hums Back', hint: 'The stone is humming four notes, over and over, as if it waits for something to hum with it.', verb: 'hold it to the stone', color: '#ffe0b0', gain: 80, text: 'It answers the hum in your hand. You have heard those four notes before, on your first morning.', tune: true },
  ],
  verdant: [{ id: 'v_fire', x: 90.2, z: 23.2, needs: 'zap', name: 'The Firefly Tree', hint: 'The fireflies come close, look at your hands, and leave again. They want a light worth following.', verb: 'let Zapachou shine', color: '#c8ffb0', gain: 260, text: 'They take the colour of his fur and dance it once around the tree. Where they settle, there is a nest of shiny things. Fireflies collect too.' }],
  kesh: [{ id: 'k_fount', x: 65.6, z: 105, needs: 'cold', when: () => CV.still, name: 'Ice in the Sun Age', hint: 'A fountain, dry for a hundred years. It would take something much colder than anything this desert has seen.', verb: 'fill the basin with ice', color: '#d8f4ff', gain: 400, text: 'A crowd gathers. Nobody has a word for it. Zara already has a price for it: "I will sell it by the gram, my dear. You get a third."' }],
  nocturne: [{ id: 'n_row', x: 80, z: 16, needs: 'light', name: 'The Dead Lanterns', hint: 'Nine lanterns, all dead. They would need a light that was not lit from this night.', verb: 'light the first lantern', color: '#ffd9a0', gain: 420, text: 'One after another they catch, all nine, down the road. Lio, far away: "Nine more! I have never counted past forty. I will have to learn new numbers."' }],
};

const anomState = prog => { const a = prog.anom || (prog.anom = {}); for (const k of ['said', 'cracks', 'n', 'uses', 'landed']) a[k] = a[k] || {}; if (!a.on && prog.story && prog.story.step > STEP_AT.g_colossus) { a.on = 1; a.late = 1; } return a; };
const ODD = { t: 0, hold: '', holdT: 0, visit: 0, land: 0, used: null, last: -99 };
const crackWidth = id => (G.prog.anom && G.prog.anom.cracks[id]) || 0;

// ---------- The crack itself ----------

const CRACK_VERT = 'varying vec3 vP, vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
// Every age breaks in its own way. Each shape sets d (inside: below 0) and may add light in the opening (vein).
const CRACK_SHAPE = {
  glacius: `float zig = (n2(vec2(vP.y * 1.5, 3.1)) - 0.5) * 0.34 + (abs(fract(vP.y * 1.9 + 0.2) - 0.5) - 0.25) * 0.22 + (n2(vec2(vP.y * 13.0, 9.0)) - 0.5) * 0.05;
    float w = W * pow(1.0 - v * v, 0.7) * (0.55 + 0.7 * n2(vec2(vP.y * 2.6, T * 0.22))), side = vP.x - zig * (0.35 + W * 0.4); d = abs(side + sin(vP.y * 21.0) * 0.012 * W) - w * 0.5;`, // ice: a jagged line
  haven: `float bow = (cos(v * 2.1 + 0.3) - 0.62) * (0.20 + W * 0.28), side = vP.x - bow, thread = abs(fract(vP.y * 11.0) - 0.5) * 0.10 * W * step(0.0, side) * (0.4 + n2(vec2(floor(vP.y * 11.0), 2.0)));
    d = abs(side) - W * 0.5 * pow(1.0 - v * v, 0.85) * (0.92 + 0.08 * sin(T * 1.3 + vP.y * 2.0)) + thread;`, // home-made cloth: a tear with a frayed edge
  verdant: `float t = v * 0.5 + 0.5, leaf = 1.62 * pow(t, 0.62) * pow(1.0 - t, 0.9), side = vP.x - sin(v * 1.6) * 0.10, saw = fract(vP.y * 5.0 - abs(side) * 2.6) * 0.055 * W;
    d = abs(side) - W * 0.62 * leaf + saw * leaf; float rib = abs(fract(vP.y * 2.6 - abs(side) * 2.2) - 0.5) * 0.38; vein = (exp(-abs(side) * 150.0) * 0.9 + exp(-rib * 120.0) * 0.35) * smoothstep(0.2, 0.7, W);`, // the forest: a leaf, with its ribs
  kesh: `float t = v * 0.5 + 0.5, step1 = 1.0 - floor(t * 7.0) / 7.6; d = max(abs(vP.x) - W * 0.56 * step1, abs(vP.y) - H * K * 0.985);`, // masons: a door in steps
  nocturne: `float R0 = H * K * 0.96, th = W * 0.86 + 0.01, R1 = R0 * 1.12; vec2 q = vec2(vP.x - R0 * 0.72, vP.y); d = max(length(q) - R0, R1 - length(q - vec2(R1 - R0 + th, 0.0)));`, // the long night: a moon
};
const crackFrag = planet => `varying vec3 vP, vW; uniform float T, W, K, H, sky, az0, ready, snow; uniform vec3 top, low, sun, land; uniform sampler2D pano; ${HZ_NOISE}
void main() {
  float v = vP.y / (H * max(K, 0.001)), d = 1.0, vein = 0.0; if (abs(v) > 1.0) discard;
  ${CRACK_SHAPE[planet]}
  float o = max(d, 0.0), px = fwidth(d) + 0.004, inside = smoothstep(px, -px, d) * sky;
  vec3 r = normalize(vW - cameraPosition); float az = atan(r.x, r.z), te = r.y / max(length(r.xz), 0.05);
  vec3 col = mix(low, top, smoothstep(-0.02, 0.42, r.y)); col = mix(col, land, smoothstep(0.006, -0.006, r.y));
  // The other place is a real one: a picture all the way round, taken there.
  float edgeIn = smoothstep(0.0, -0.16, d); vec2 uv = vec2(fract((az - az0) / 6.2831853 + 0.5), clamp((te + 0.45) / 1.3, 0.004, 0.996)); uv += (vec2(n2(vec2(uv.y * 60.0, T * 0.7)), n2(vec2(uv.x * 260.0, T * 0.9))) - 0.5) * vec2(0.0012, 0.004) * (1.0 - edgeIn);
  vec3 pic = texture2D(pano, uv).rgb; pic = pow(pic, vec3(2.2)); pic = pic * (0.92 + 0.9 * pic) * 1.12; col = mix(col, pic, ready * smoothstep(0.84, 0.60, te));
  if (snow > 0.5) for (int i = 0; i < 3; i++) { float s = 40.0 + float(i) * 26.0; vec2 g = vec2(az * s * 0.8 + T * (0.5 - float(i) * 0.3), te * s + T * (3.4 + float(i))), c = floor(g); float h = h1(c + float(i) * 17.0); col += vec3(0.75, 0.82, 0.95) * smoothstep(0.13, 0.03, length(fract(g) - vec2(0.3 + 0.4 * h, 0.5))) * step(0.62, h) * 0.6; }
  vec3 rim = mix(vec3(1.0, 0.62, 0.72), vec3(0.62, 1.0, 0.86), 0.5 + 0.5 * sin(vP.y * 2.6 + T * 0.8 + o * 9.0));
  float line = exp(-abs(d) * 85.0) * 2.6, halo = (exp(-o * 13.0) * 0.55 + exp(-o * 3.6) * 0.10) * (0.85 + 0.15 * sin(T * 3.1 + vP.y * 4.0));
  float edge = smoothstep(1.0, 0.8, abs(v)) * smoothstep(1.5, 0.9, abs(vP.x)); col += rim * exp(d * 16.0) * 0.5 * step(d, 0.0) + vec3(1.0, 0.95, 0.85) * vein;
  gl_FragColor = vec4((col * inside + (1.0 - inside) * rim * halo + vec3(1.0, 0.95, 0.9) * line) * edge, inside * edge);
}`;
// What lies on the other side: top of the sky, horizon, sun, land (until the picture is there), then which world, which way the picture is turned, and whether it snows there.
const CRACK_VIEW = { glacius: ['#3a78c8', '#ffd9a0', '#fff0c8', '#4a6a34', 'haven', -2.39, 0], haven: ['#16307a', '#a8b8e8', '#ffb880', '#c8d8ee', 'glacius', 1.57, 1], verdant: ['#2a5cb0', '#c8d4f0', '#ffc890', '#8a9ac0', 'glacius', -0.2, 1], kesh: ['#1a1636', '#5a4a8a', '#e8e0ff', '#1c1830', 'nocturne', -2.5, 0], nocturne: ['#4a90d8', '#ffe8b8', '#fff4d0', '#c89a5a', 'kesh', -1.88, 0] };
const PANO = {}; // world: texture, asked for when a crack is about to be seen
function panoOf(world, then) {
  const P = PANO[world] || (PANO[world] = { tex: null, wait: [] }); if (P.tex) return then(P.tex); P.wait.push(then); if (P.asked || !window.SF_ASSETS || !SF_ASSETS['pano_' + world]) return; P.asked = true;
  imageFromAsset('pano_' + world).then(i => { if (!i) return; const t = P.tex = new THREE.Texture(i); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; for (const f of P.wait) f(t); P.wait = []; });
}
const homeAz = () => { const v = CRACK_AT.glacius.view - 0.22; return Math.atan2(-Math.cos(v), -Math.sin(v)); }; // straight through the crack as the film looks at it
function crackMesh(planet, h, flat) {
  const V = CRACK_VIEW[planet], c = V.slice(0, 4).map(q => new THREE.Color(q)), m = new THREE.ShaderMaterial({ vertexShader: CRACK_VERT, fragmentShader: crackFrag(planet), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    extensions: { derivatives: true }, uniforms: { T: SC_TIME, W: { value: 0.05 }, K: { value: 1 }, H: { value: h }, sky: { value: flat ? 0 : 1 }, az0: { value: (planet === 'glacius' ? homeAz() : 0) - V[5] }, snow: { value: V[6] }, ready: { value: 0 }, pano: { value: null }, top: { value: c[0] }, low: { value: c[1] }, sun: { value: c[2] }, land: { value: c[3] } } });
  const o = new THREE.Mesh(geo('crack-' + h, () => new THREE.PlaneGeometry(3.2, h * 2 + 0.1)), m); o.frustumCulled = true; o.renderOrder = 3; o.userData.w = 0; o.userData.look = V[4]; return o;
}
// Twelve metres from the ship, on open ground, on the side of the town.
const CRACK_AT = { glacius: { x: 116.4, z: 108.4, view: Math.PI - 0.12, far: 7.6 }, kesh: { x: 34.4, z: 68.3, view: 0, far: 7 } }; // chosen by hand where the street is full
function crackSpot() {
  if (CRACK_AT[G.planet.id]) return CRACK_AT[G.planet.id];
  if (ODD.spotOf === G.planet.id && ODD.spot) return ODD.spot;
  const s = shipPos(), o = outpostOf(G.planet.id), a0 = Math.atan2(o.cy - s.y, o.cx - s.x); let best = null, bs = -1e9;
  const others = [...npcsHere().map(npcPos), garagePos(), { x: o.cx, y: o.cy }];
  for (let i = 0; i < 48; i++) for (const r of [330, 390, 460]) {
    const a = a0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.13, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r; if (blockedAt(x, y, 60) || landD(x / PX, y / PX) > -1.4) continue;
    const near = Math.min(...others.map(q => dist(x, y, q.x, q.y))), sc = Math.min(near, 260) - Math.abs(a - a0) * 60 - (r - 330) * 0.2; if (sc > bs) { bs = sc; best = { x: x / PX, z: y / PX }; }
  }
  ODD.spotOf = G.planet.id; return (ODD.spot = best || { x: s.x / PX + 7, z: s.y / PX });
}
function setOdd() {
  ODD.world = R.world; ODD.planet = G.planet.id; ODD.visit = 0; ODD.land = 0; ODD.hold = ''; ODD.used = null; ODD.spotOf = ''; ODD.marks = []; ODD.crack = null; ODD.busy = 0; ODD.greeted = false;
  if (!RIFTS[G.planet.id] && !CRACK_VIEW[G.planet.id]) return;
  const c = crackSpot(), m = ODD.crack = crackMesh(G.planet.id, 1.45, false); m.position.set(c.x, terrainY(c.x, c.z) + 1.55, c.z); m.visible = false; R.world.add(m);
  if (G.planet.id !== 'glacius') { const s = shipPos(); m.material.uniforms.az0.value = Math.atan2(c.x - s.x / PX, c.z - s.y / PX) - CRACK_VIEW[G.planet.id][5]; } // the best of the view is the first you see, walking up from the ship
  ODD.pool = glow('#ffd8d0', 3.4, c.x, 0.15, c.z, R.world, 0); m.userData.w = CRACK_W[crackWidth(G.planet.id)];
  for (const q of RIFTS[G.planet.id] || []) { const k = crackMesh(G.planet.id, 1.1, true); k.position.set(q.x, terrainY(q.x, q.z) + 0.07, q.z); k.rotation.set(-Math.PI / 2, 0, 0.7); k.material.uniforms.W.value = 0.05; k.visible = false; R.world.add(k); ODD.marks.push([q, k]); }
}
const CRACK_W = [0, 0.045, 0.42, 1.15];

// ---------- Every frame ----------

function heldThing() { const id = G.prog.equipped, g = ODD.used; if (g && G.time - g.at < 20 && !g.told) return { id: g.id, era: GADGET_ERA[g.id], gadget: true }; return { id, era: MADE_IN[id] }; }
// The pictures: called when the land is drawn, also during films.
function viewAnomaly(dt) {
  const a = anomState(G.prog), id = G.planet.id;
  if (ODD.world !== R.world || ODD.planet !== id) setOdd();
  updateHens(dt);
  if (ODD.frost) { const f = ODD.frost, k = Math.min(1, (G.time - f.t0) / 1.4); f.m.scale.setScalar(Math.max(0.01, f.big * easeIO(k))); if (k >= 1 || k < 0) ODD.frost = null; }
  if (!ODD.crack) return;
  const w = crackWidth(id), m = ODD.crack, u = m.material.uniforms;
  if (!ODD.film) { m.userData.w += (CRACK_W[w] - m.userData.w) * Math.min(1, dt * 1.6); u.W.value = m.userData.w; u.K.value += ((w ? 1 : 0) - u.K.value) * Math.min(1, dt * 1.2); }
  if ((w > 0 || ODD.film) && !m.userData.asked) { m.userData.asked = true; panoOf(m.userData.look, t => { u.pano.value = t; u.ready.value = 1; }); }
  m.visible = u.K.value > 0.02 && (w > 0 || !!ODD.film); ODD.pool.visible = m.visible; ODD.pool.material.opacity = 0.16 + u.W.value * 0.22;
  if (m.visible) m.rotation.y = Math.atan2(R.camera.position.x - m.position.x, R.camera.position.z - m.position.z);
  for (const [q, k] of ODD.marks) k.visible = !!a.on && !a.uses[q.id] && (!q.when || q.when());
}
// What it does: called with the simulation.
function stepAnomaly(dt) {
  const a = anomState(G.prog), id = G.planet.id, p = G.player, w = crackWidth(id), m = ODD.crack; if (!m || ODD.planet !== id) return;
  if (G.cine || G.dialogue || G.prologue || G.flight || G.kart) { ODD.holdT = 0; return; }
  const px = p.x / PX, pz = p.y / PX, danger = G.combatT > 0 || G.enemies.some(e => e.aware && !e.dead && dist(e.x, e.y, p.x, p.y) < 700);
  ODD.land += dt; if (ODD.busy > 0) ODD.busy -= dt;
  if (id === 'glacius') glaciusOdd(a, px, pz, danger, dt);
  // The hum of the crack.
  const dc = Math.hypot(px - m.position.x, pz - m.position.z);
  if (w && dc < 9 && AUDIO.ctx && NATURE.out && (ODD.hum = (ODD.hum || 0) - dt) <= 0) { ODD.hum = 1.7; const k = 0.045 * (1 - dc / 9) * (0.7 + w * 0.2); voice('sine', 587, 590, 2.2, k, 0, 0, 0.8); voice('sine', 880, 877, 2.0, k * 0.5, 0.1, 0.2, 0.8); }
  if (w && dc < 2.6 && !danger && !G.nearPlace && REACH[id]) { const n = REACH[id].findIndex((_, i) => i < w && !a.uses[`${id}:${i}`]); G.nearPlace = { kind: 'odd', text: n < 0 ? 'put your hand in the crack again' : 'put your hand into the crack', use: () => reachIn(a, id, n) }; }
  if (danger) { ODD.holdT = 0; return; }
  for (const [q, k] of ODD.marks) if (k.visible) riftHere(a, q, Math.hypot(px - q.x, pz - q.z));
  // First words after a landing.
  if (a.late && a.late < 2 && ODD.land > 8 && id !== 'pyra') { a.late = 2; toast(fillName('ARIA: Something has changed while we were away, {name}. Look at what you are holding.'), CHARACTERS.aria.color); ODD.last = G.time; saveGame(); }
  notice(a, id, dt);
}
function notice(a, id, dt) {
  const h = heldThing(); if (h.id !== ODD.hold) { ODD.hold = h.id; ODD.holdT = 0; } ODD.holdT += dt;
  if (id === 'pyra' || a.mute || h.era === undefined || h.era === ERA[id] || ODD.holdT < (h.gadget ? 1.5 : 6) || ODD.land < 20 || ODD.visit >= 3 || G.time - ODD.last < 90 && ODD.last > 0) return;
  const newer = h.era > ERA[id]; if (newer && !a.on) return;
  if ((a.n[id] || 0) >= 6 || a.said[`${id}:${h.id}`]) return;
  const w = WEAPONS[h.id], fits = k => k === h.id || k === 'any' || h.gadget && k === 'used:' + h.id || !h.gadget && w && (k === 'gun' && isRanged(w) || k === 'glow' && isGlow(h.id) || k === 'cold' && RIFT_NEEDS.cold(h.id) || k === 'era0' && h.era === 0);
  const near = who => who === 'hero' || who === 'aria' || npcsHere().some(n => n.id === who && dist(npcPos(n).x, npcPos(n).y, G.player.x, G.player.y) < 400), own = NOTICES[id] || [];
  let i = own.findIndex((q, j) => fits(q[0]) && !a.said[id + '#' + j] && near(q[1])), q = i >= 0 ? own[i] : null;
  if (q) a.said[id + '#' + i] = 1; else if (own.some((o, j) => fits(o[0]) && !a.said[id + '#' + j]) && ODD.holdT < 45) return; // somebody nearby has something better to say
  else { const list = newer ? NOTICE_NEW : NOTICE_OLD; i = list.findIndex((o, j) => !a.said['all' + newer + j]); if (i < 0) return; a.said['all' + newer + i] = 1; q = ['', ...list[i]]; }
  a.said[`${id}:${h.id}`] = 1; a.n[id] = (a.n[id] || 0) + 1; ODD.visit++; ODD.last = G.time; if (h.gadget) ODD.used.told = true;
  oddSay(q[1], q[2]);
  if (newer) { a.c = a.c || {}; a.c[id] = (a.c[id] || 0) + 1; if (a.c[id] % 2 === 1) setTimeout(() => { if (G.running && G.planet.id === id) openCrack(id, crackWidth(id) + 1); }, 4600); }
  saveGame();
}
// One line, never a window: a thought of yours in italics, or somebody's voice in their colour.
function oddSay(who, text) {
  if (AUDIO.ctx && NATURE.out) { voice('sine', 1175, 1170, 0.9, 0.05, 0, -0.2, 0.01); voice('sine', 1760, 1755, 1.1, 0.035, 0.12, 0.2, 0.01); }
  Voice.tell(who, text);
}
function openCrack(id, to, quiet) {
  if (storyOver()) return; // the circle is closed, and so is the air
  if (id === 'verdant' && GREEN.Q && GREEN.Q.seen && !chapterHas('v_queen')) return; // not in front of the Queen
  const a = anomState(G.prog), was = a.cracks[id] || 0; to = Math.min(3, to); if (to <= was) return; a.cracks[id] = to; a.on = 1;
  if (!quiet && G.planet.id === id) { iceCrack(0.6); if (typeof scoreHush === 'function' && !(G.combatT > 0)) scoreHush(2.4); Voice.tell('aria', CRACK_LINES[to]); if (R.world && ODD.crack) { ODD.crack.visible = true; burst(ODD.crack.position.x * PX, ODD.crack.position.z * PX, '#ffe6e0', 26, 1.6); } }
  saveGame();
}
function reachIn(a, id, n) {
  if (ODD.busy > 0) return; ODD.busy = 1.6; const c = ODD.crack.position; iceCrack(0.25); burst(c.x * PX, c.z * PX, '#ffe6e0', 16, 1.4);
  if (n < 0) { toast(pick(['Something pats the back of your hand.', 'Warm wind. A dog barks, a very long time away.', 'Nothing this time. Somebody whistles.', 'Your watch comes back four minutes older.']), '#f4e6e0', 5500, true); return; }
  const [text, gift] = REACH[id][n]; a.uses[`${id}:${n}`] = 1; sfx('quest'); toast(text, '#ffe9dc', 7000);
  if (gift === 'heal') { G.player.hp = Math.min(maxHp(), G.player.hp + 40); G.prog.potions = (G.prog.potions || 0) + 1; toast('+1 medkit', '#6bff8a'); } else if (gift === 'vigor') { G.prog.vigor = (G.prog.vigor || 0) + 5; G.player.hp = maxHp(); toast('+5 health, for good', '#ffd98a'); } else dropGold(c.x * PX, c.z * PX + 30, gift);
  saveGame();
}
function riftHere(a, q, d) {
  if (d > 3.2) return; const ok = RIFT_NEEDS[q.needs](G.prog.equipped);
  if (ok) { if (!G.nearPlace) G.nearPlace = { kind: 'odd', text: q.verb, use: () => useRift(a, q) }; }
  else if (d < 2.4 && !ODD['h' + q.id + q.needs]) { ODD['h' + q.id + q.needs] = 1; oddSay('hero', q.hint); }
}
function useRift(a, q) {
  a.uses[q.id] = 1; a.on = 1; ODD.holdT = -10; const x = q.x * PX, y = q.z * PX, c = new THREE.Color(q.color);
  shakeCamera(5); burst(x, y, q.color, 60, 1.2); if (q.needs === 'cold' || q.needs === 'fire') iceCrack(1); else sfx('charge');
  for (let i = 1; i < 6; i++) setTimeout(() => { if (G.running && G.planet) { burst(x + Math.cos(i * 1.3) * i * 26, y + Math.sin(i * 1.3) * i * 26, q.color, 18, 1 + i * 0.3); } }, i * 170);
  if (q.tune && AUDIO.ctx && NATURE.out) [392, 440, 587, 784].forEach((f, i) => { voice('sine', f, f, 1.6, 0.14, i * 0.42, 0, 0.02); voice('triangle', f * 2, f * 2, 1.0, 0.03, i * 0.42, 0, 0.02); });
  if (q.id === 'h_pond') frostOver(q);
  let gain = ''; if (q.gain === 'vigor') { G.prog.vigor = (G.prog.vigor || 0) + 5; G.player.hp = maxHp(); gain = '+5 health, for good'; } else { gain = `+${q.gain} credits`; setTimeout(() => { if (G.running) dropGold(x, y, q.gain); }, 700); }
  if (q.flag) a.said[q.flag] = 1; setTimeout(() => { if (G.running) { placeCard('Wrong age, right tool', q.name, q.text, gain); sfx('quest'); } }, 900);
  if ((MADE_IN[G.prog.equipped] ?? -1) > ERA[G.planet.id] && crackWidth(G.planet.id) < 3) setTimeout(() => { if (G.running) openCrack(G.planet.id, crackWidth(G.planet.id) + 1); }, 9000);
  saveGame();
}
function frostPicture() { // clear blue in the middle, white at the rim, and the lines where it stopped
  return cityTexture('frost', 512, 512, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2), rnd = seededRandom(31); for (const [k, q] of [[0, '#2f6f94'], [0.45, '#4d93b6'], [0.8, '#9ccbe0'], [0.93, '#e4f3fa'], [1, '#ffffff']]) g.addColorStop(k, q); c.fillStyle = g; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(235,248,255,${0.05 + rnd() * 0.16})`; c.beginPath(); c.arc(rnd() * w, rnd() * w, 1 + rnd() * rnd() * 16, 0, TAU); c.fill(); }
    const crack = (x, y, a, n, wide) => { c.lineWidth = wide; c.strokeStyle = 'rgba(244,252,255,.85)'; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.7; const l = 12 + rnd() * 26; x += Math.cos(a) * l; y += Math.sin(a) * l; c.lineTo(x, y); if (wide > 1 && rnd() < 0.4) { c.stroke(); crack(x, y, a + (rnd() < 0.5 ? 0.9 : -0.9), 4, wide * 0.45); c.lineWidth = wide; c.beginPath(); c.moveTo(x, y); } } c.stroke(); };
    for (let i = 0; i < 7; i++) crack(w * 0.52, w * 0.47, i / 7 * TAU + rnd() * 0.5, 10, 2.6);
  });
}
function frostOver(q) {
  const m = new THREE.Mesh(geo('frost-disc', () => new THREE.CircleGeometry(1, 40)), new THREE.MeshStandardMaterial({ map: frostPicture(), color: '#ffffff', roughness: 0.2, metalness: 0, transparent: true, opacity: 0.94, envMapIntensity: 1.3 })), pond = q.id === 'h_pond';
  m.rotation.x = -Math.PI / 2; m.position.set(pond ? 30 : q.x, pond ? 0.05 : 0.5, pond ? 45 : q.z); m.receiveShadow = true; R.world.add(m); const big = pond ? 3.4 : 1.1, t0 = G.time;
  m.scale.setScalar(0.01); ODD.frost = { m, big, t0 };
}

// ---------- Glacius: the calendar, the arch, the Hall of Old Things ----------

function glaciusOdd(a, x, z, danger, dt) {
  const hall = Math.hypot(x - CITY.x, z - CITY.z);
  if (!a.date && stepFrom('g_lab') && !storyOver() && hall < 13 && !danger) { if ((ODD.dateT = (ODD.dateT || 0) + dt) > 1.6) { ODD.dateT = 0; calendarScene(a); return; } }
  // The scanner arch in the lab yard: Bright weapons must wait, antiques may pass.
  const da = Math.hypot(x - ARCH.x, z - ARCH.z), bar = R.city && R.city.bar, id = G.prog.equipped, old = RIFT_NEEDS.older(id);
  if (bar) { const want = da < 3.4 && (old || MADE_IN[id] === undefined) || a.uses.g_arch && da < 3.4 ? 1.25 : 0; bar.rotation.z += (want - bar.rotation.z) * Math.min(1, dt * 5); }
  if (da < 2.6 && !danger) {
    const k = old ? (MADE_IN[id] === 0 ? 'myth' : 'farm') : 'bright';
    if (ODD.arch !== k) { ODD.arch = k; sfx('ui'); toast(k === 'bright' ? 'Arch: "Registered weapon. Please holster. Have a pleasant day."' : k === 'farm' ? 'Arch: "Scanning. ... Farm tool. Proceed."' : 'Arch: "Scanning. ... Scanning. ... Myth. Proceed."', '#ffd9a0', 6000);
      if (old && !a.uses.g_arch) { a.uses.g_arch = 1; setTimeout(() => { if (!G.running || G.planet.id !== 'glacius') return; sfx('chest'); placeCard('Wrong age, right tool', 'The Evidence Locker', 'Everything the Syndicate took off the lab staff. Including a lunch.', '+180 credits'); dropGold((ARCH.x + 1.6) * PX, (ARCH.z + 1.8) * PX, 180); dropPickup('potion', (ARCH.x + 0.8) * PX, (ARCH.z + 2.2) * PX); saveGame(); }, 1500); } }
  } else if (da > 6) ODD.arch = '';
  // Three glass cases.
  if (!a.uses.g_hall && a.date && Math.hypot(x - 96.4, z - 113.8) < 3.4 && !danger) {
    a.uses.g_hall = 1; placeCard('Hall of Old Things', 'Case 11', 'Spear, Homestead Age, maker unknown. Note the small notch below the blade. Beside it, a child\'s painting of a ship on a water tower, "artist unknown". The third case is empty. Its label says: Reserved.', '+45 credits'); G.prog.gold += 45; sfx('quest');
    if (id === 'scrap_spear') setTimeout(() => { if (G.running && !G.dialogue && !G.cine) playDialogue([['docent', 'Please return the exhibit to its case.'], ['docent', '... You say it is yours. That is what the last visitor said. Same face, too.'], ['docent', 'A loan fee, then. A hundred and fifty. Do sign for it. ... You sign exactly like them.']], () => { G.prog.gold += 150; toast('+150 credits', '#ffd54a'); saveGame(); }); }, 5200);
    saveGame();
  }
}
// The first time. The board turns its own date over; far off, something thin and bright opens beside the ship; somebody comes out.
function calendarScene(a) {
  const B = BOARD, c = crackSpot(), late = stepPast('g_colossus'); a.date = 1; a.on = 1;
  scoreClock(0.9);
  const flip = () => { boardWrite(['', '', '', '', '']); for (let i = 0; i < 26; i++) flapClick(i * 0.045); setTimeout(() => { boardWrite(['GLACIUS BASE', '', 'DAY 211', 'OF THE YEAR 3391', '']); for (let i = 0; i < 30; i++) flapClick(i * 0.05); }, 1100); if (R.city) R.city.pageT = 14; };
  playCine([
    { dur: 4.6, fov: 44, start: flip, at: (t, pos, look) => { const k = easeIO(t), n = BOARD.n; look.set(B.x, B.y, B.z); pos.set(B.x + n[0] * (8.4 - k * 3.2), B.y - 1.5 + k * 0.7, B.z + n[1] * (8.4 - k * 3.2)); } },
  ], () => { R.cam.ready = false; playDialogue([['aria', '{name}. Read the year again, slowly.'], ['brann', '3391. Why, what year did you think it was?'], ['aria', late ? 'We were here, Captain, and never looked at the wall. We come from 3127.' : 'We left home this morning, Captain. In 3127.']], () => crackScene(a, c)); }, { rare: true });
}
function crackScene(a, c) {
  const m = ODD.crack, u = m.material.uniforms, y = terrainY(c.x, c.z), { view, far } = c.view === undefined ? clearView(c.x, c.z) : c, once = {}, at = (k, f) => { if (!once[k]) { once[k] = 1; f(); } };
  ODD.film = true; G.hush = true; stopMusic(); scoreClock(0); u.K.value = 0; u.W.value = 0; m.userData.w = 0; a.cracks.glacius = Math.max(1, a.cracks.glacius || 0);
  setHens(); const hen = HENS.list.find(h => h.rude), ca = Math.PI / 2 - view, fx = Math.sin(ca), fz = Math.cos(ca), side = [fz, -fx]; if (hen) Object.assign(hen, { still: true, walkway: false, grow: 0, x: c.x, z: c.z, a: ca });
  const cam = (r, a2, h, pos) => pos.set(c.x + Math.cos(view + a2) * Math.min(r, far), y + h, c.z + Math.sin(view + a2) * Math.min(r, far));
  R.city.empty = true;
  playCine([
    // A second of nothing at all. Then a hair of light, from the top down.
    { dur: 3.6, fov: 46, at: (t, pos, look) => { cam(7.4 - t * 0.8, 0.25, 1.5, pos); look.set(c.x, y + 1.5, c.z); },
      tick: (t, dt) => { m.visible = true; const k = clamp((t - 0.36) / 0.5, 0, 1); u.K.value = k * k; u.W.value = 0.02 * k; if (t > 0.34) at('a', () => { if (AUDIO.ctx && NATURE.out) voice('sine', 2349, 2340, 3.2, 0.06, 0, 0, 0.6); }); if (t > 0.8) at('b', () => { iceCrack(0.8); shakeCamera(6); scoreCue('time'); }); } },
    // It opens a hand wide, and there is a summer evening in it.
    { dur: 4.4, fov: 34, at: (t, pos, look) => { cam(4.6 - easeIO(t) * 0.7, -0.22, 0.95, pos); look.set(c.x, y + 1.15 - easeIO(clamp(t * 2 - 1, 0, 1)) * 0.55, c.z); },
      tick: (t, dt) => { u.K.value = 1; u.W.value = 0.02 + 0.62 * easeIO(clamp(t / 0.4, 0, 1)); if (t > 0.05) at('c', () => { iceCrack(1); sfx('charge', 0.6); });
        if (hen) { const k = easeIO(clamp((t - 0.52) / 0.3, 0, 1)); hen.grow = clamp((t - 0.5) * 12, 0, 1); hen.x = c.x + fx * k * 0.95; hen.z = c.z + fz * k * 0.95; hen.ph = k < 1 && t > 0.52 ? hen.ph + dt * 9 : 0; hen.a = ca; hen.peck = 0; if (t > 0.55) at('stop', () => { scoreHush(9); }); if (t > 0.86) at('bok', () => cluck(1.4)); } } },
    // She looks at the future. She is not impressed.
    { dur: 3.6, fov: 30, at: (t, pos, look) => { const e = hen || { x: c.x, z: c.z }; pos.set(e.x + fx * 1.75 + side[0] * 0.35, y + 0.42, e.z + fz * 1.75 + side[1] * 0.35); look.set(e.x, y + 0.36, e.z); },
      tick: (t, dt) => { u.W.value = t < 0.72 ? 0.64 : Math.max(0.045, 0.64 - (t - 0.72) * 6); if (t > 0.72) at('shut', () => { iceCrack(0.5); if (hen) hen.peck = 0; });
        if (hen) { hen.a = ca + (t < 0.22 ? 0 : t < 0.42 ? 0.7 : t < 0.62 ? -0.7 : 0); hen.peck = t > 0.84 && t < 0.9 ? 0.3 : 0; if (t > 0.73 && t < 0.8) { hen.y = Math.sin((t - 0.73) / 0.07 * Math.PI) * 0.22; } else hen.y = 0; if (t > 0.82) at('bok2', () => cluck(1.3, 0.8)); } } },
  ], () => {
    R.city.empty = false; ODD.film = false; u.W.value = m.userData.w = 0.045; u.K.value = 1; R.cam.ready = false; saveGame();
    playDialogue([['aria', 'That is a chicken.'], ['brann', 'What is a chicken?'], ['aria', 'That is Mira\'s chicken, {name}. The rude one. She was in the yard this morning, two hundred and sixty-four years ago.'],
      ['aria', 'She does not belong here, {name}. Neither does your spear. Neither, I am told, do I. It seems the air minds.'], ['brann', 'Then you are very late for something, friend. Or very early. Does it bite?']],
    () => { G.hush = false; scoreRelease(); setHens(); banner('A crack between the ages', 'It stands by your ship. Put your hand in.'); saveGame(); });
  }, { rare: true });
}

// ---------- What people say about it all ----------

const NPC_LINES = [
  { who: 'mira', when: () => G.prog.anom.date, line: [['mira', 'One of my hens is missing, {name}. The rude one. If you see her, do not argue with her. You will lose.'], ['aria', 'She is fine, Elder Mira. She is ... abroad.']] },
  { who: 'mira', when: () => G.prog.anom.said.committee, line: [['mira', 'Leave my hens alone, {name}. They remember.']] },
  { who: 'tobi', when: () => G.prog.anom.said.wrench, line: [['tobi', 'My wrench! Where? IN the pond? Under it? How did you ... never mind!']] },
  { who: 'tobi', when: () => (G.prog.buddy || {}).zap === 4, line: [['tobi', 'You have a WHAT? Does it bite? Can it charge a battery? Can it charge TWO batteries? Bring it here!']] },
  { who: 'mira', when: () => crackWidth('haven') > 1, line: [['mira', 'There is a line of light by your ship. The beans near it are up already. I planted them on Tuesday.'], ['mira', 'I am not complaining. I am telling you that I have noticed.']] },
  { who: 'brann', when: () => (G.prog.buddy || {}).zap < 4 && stepPast('g_brann'), line: [['brann', 'That is the fuse thief again. Third blackout this week. If you see something small and guilty, tell me.']] },
  { who: 'brann', when: () => (G.prog.buddy || {}).zap === 4, line: [['brann', 'You found the fuse thief. And it likes you. Fine. It is your fuse thief now. Keep it off my skiff.']] },
  { who: 'brann', when: () => G.prog.anom.date, line: [['brann', 'The chicken has been on the walkway since noon. It walks and walks and gets nowhere.'], ['brann', 'I have worked here nineteen years, friend. I understand that chicken.']] },
  { who: 'oren', when: () => (G.prog.buddy || {}).zap === 4, line: [['oren', 'You fed it? We tried for a year! What did you use?'], ['oren', 'Iron. Of course. It eats old electricity. The slow kind. Ours is too fast for it, poor thing.']] },
  { who: 'oren', when: () => G.prog.anom.date, line: [['oren', 'Tell me about soup. Real soup. With bits in it. Start at the beginning and leave nothing out.']] },
  { who: 'nalu', when: () => crackWidth('verdant') > 1, line: [['nalu', 'A line of light stands by your canoe. A bird came out of it, wearing a leaf. It has already chosen a hut.']] },
  { who: 'zara', when: () => crackWidth('kesh') > 1, line: [['zara', 'There is a slit of light by your ship, my dear, and a hen in a turban guarding it. I offered her a partnership. She walked away. A professional.']] },
  { who: 'ves', when: () => crackWidth('nocturne') > 1, line: [['ves', 'A bird in a tall hat came to the gate this evening. It is always this evening. I gave it a lantern.']] },
  { who: 'kiri', when: () => G.prog.found.v_spear, line: [['kiri', 'Everybody tries. My father tried. It likes you. That is not fair.']] },
  { who: 'zara', when: () => MADE_IN[G.prog.equipped] === 5, line: [['zara', 'Put that away, my dear. I have not sold those here yet.']] },
  { who: 'zara', when: () => crackWidth('kesh') > 0, line: [['zara', 'Where did I get it? When, dear. The question is always when.']] },
  { who: 'zara', when: () => stepPast('k_still'), line: [['zara', 'Everybody in this sector buys from me. Nobody ever asks why my prices are the same in every century.']] },
  { who: 'dex', when: () => storyOver(), line: [['dex', 'I heard the dragon sleeps by your ship now. Nobody will steal the ship, then. Good thinking, soldier.']] },
  { who: 'ilse', when: () => kilnAge() > 0 && stepPast('p_camp') && stepIs('p_match'), line: [['ilse', 'He ate a helmet, two spoons and a flag. The flag was the enemy\'s. Good dragon.']] },
  { who: 'dex', when: () => stepPast('p_match') && !stepPast('p_gate'), line: [['dex', 'You beat the Cinders? Nobody beats the Cinders. They are painting your face on a rock.']] },
  { who: 'dex', when: () => stepPast('to_pyra2'), line: [['dex', 'The imps want a rematch. They have started training. It is terrible to watch.']] },
  { who: 'ilse', when: () => stepIs('voss'), line: [['ilse', 'They are all at the Gate. Go. We are right behind your dragon. A long way behind.']] },
  { who: 'tobi', when: () => stepPast('h_lumen'), line: [['tobi', 'There was a pot lid in her hull when we first found her. Who mends a starship with a pot lid? ... I just did.']] },
];
function oddTalk(id) {
  const a = anomState(G.prog); const i = NPC_LINES.findIndex((q, j) => q.who === id && !a.said['npc' + j] && q.when()); if (i < 0) return false;
  a.said['npc' + i] = 1; playDialogue(NPC_LINES[i].line, saveGame); return true;
}
function oddJournal() {
  const a = G.prog.anom; if (!a || !Object.keys(a.cracks).some(k => a.cracks[k])) return '';
  const lines = { glacius: ['Their calendar says 3391. Ours says 3127. Both are right.', 'I have held the first key before. I have no memory of it. I have the feeling of it.', 'I can hear summer through it. I did not know I missed summer.'], haven: ['A thing from the Bright Age sat on a Haven fence today. The fence did not mind. Something else did.', 'Mira says the beans are early. She is right. By about a century.', 'There is a tram bell in the yard at night. There will not be trams for two hundred years.'],
    verdant: ['We have brought metal to people who have no word for it. They have made one. It sounds like your name.', 'The hen was here before us. I have stopped asking how.', 'The forest leans away from the light. Only a little.'], kesh: ['They are building the temple today. Not repairing. Building.', 'A priest asked me what I am. I said: later.', 'Sand runs into it, {name}. It never fills.'], nocturne: ['Nine hundred years of evening, and you walk in with a light. No wonder.', 'The clock in the tower moved. I am quite sure it moved.', 'If it opens further, they might get a morning.'] };
  return `<h3>Odd things</h3><p class="j-synopsis">Everything you carry belongs to an age. Hold it in an age that has not invented it yet, and something opens.</p>` + PLANETS.filter(q => a.cracks[q.id]).map(q => `<div class="j-step now"><div class="j-title">${esc(q.name)}, ${AGE_NAME[q.id]} ${'▮'.repeat(a.cracks[q.id])}${'▯'.repeat(3 - a.cracks[q.id])}</div>${lines[q.id].slice(0, a.cracks[q.id]).map(t => `<div class="j-how">${esc(fillName(t))}</div>`).join('')}</div>`).join('');
}
