// EARTH, the world: its entry in the lists of the game, and the places in it. Loaded after js/world.js. The plan is in js/earthplan.js, the drawing in js/earthcity.js.
// Earth is not in PLANETS, and that is on purpose: PLANETS is the circle (the ring on the star map, the orrery in the Hall, the order of chapters), and she threw the fifth key out of it.
// The star map shows Earth beside the ring as soon as it is unlocked (mapStops and stopPos in js/earthtale.js); the story, the saves and the Captain's list know the way.

THEMES.earth = { ground: '#3a3d42', ground2: '#2c2f34', fog: '#2a3038', decor: {}, weather: 'rain' };
PLANET_BY_ID.earth = { id: 'earth', name: 'Earth', desc: 'One night that never ended, in seven towns at once. It rains.', color: '#7fa0c8', cols: 1, rows: 1, outpost: 'earth_city', card: 'nobody fights here', alwaysNight: true, noDay: 'Twelve past four, and it stays twelve past four',
  sky: { top: '#0a0d14', night: '#0a0d14', bodies: [] } };
{ const z = { id: 'earth_city', planet: 'earth', name: 'The Town', col: 0, row: 0, tier: 0, theme: 'earth', outpost: true, enemies: [], night: [], shop: { name: 'The Night Bakery', weapons: [], gadgets: [] } }; ZONES.push(z); ZONE_BY_ID[z.id] = z; }
LAYOUTS.earth = { city: true, size: 960, style: {}, rooms: [], paths: [], rocks: [], q: {}, packs: [], t: {}, places: [],
  home: { t: [540, 387], ship: [42, -6], hub: [0, -900, 0], kart: [-900, 0, 0], npc: [], houses: [] } };
// The nine jobs. Whoever builds one fills in its row while the scripts load: Object.assign(jobs.e_bus, { begin, step, drop, skip, anchor, talk, free }) (R13-INTERFACE.md).
const jobs = { e_plates: {}, e_bus: {}, e_lines: {}, e_match: {}, e_jump: {}, e_forms: {}, e_cattle: {}, e_bell: {}, e_search: {} };
LOOKS.earth = {
  day: { top: '#2b3d63', horizon: '#495372', sun: '#8fa0bd', power: 0.13, fill: 0.95 }, night: { top: '#2b3d63', horizon: '#495372', sun: '#8fa0bd', power: 0.13, fill: 0.95 }, // a blue night (js/look-street.js has the same sky)
  ambient: '#9aa6c2', below: '#6b7384', edge: 0.20, halo: 0, // the light from everywhere: from the blue sky, and a little less blue from the ground; edge: how dark the corners of the picture are; halo: how much more a light shines at night than by day
  dusk: '#495372', sunDir: [-0.42, 0.62, 0.66], fog: [0.0022, 0.07], fogSun: 0.25, moonlit: true,
  body: { dir: [0.6, -0.8, 0.1], size: 0.001, a: '#1a0a2a', b: '#1a0a2a' }, stars: 0, band: 0, meteors: 0, clouds: 1, aurora: 0,
  grade: { lift: [0.0, 0.0, 0.0], gain: [1.0, 1.0, 1.0], sat: 1.05, con: 1.0 }, shade: [0.4, 0],
};

// The land of Earth in the form every world uses (js/world.js).
function earthLand() { const P = earthPlan(); earthHeights(); return { d: P.d.slice(), trail: P.d, n: P.n }; } // a copy: gold in the cracks and the leaf change it, the plan stays as it was
function earthPicture() {
  if (EARTH.pic) return EARTH.pic; const t = new THREE.DataTexture(earthHeights(), EARTH.HN, EARTH.HN, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return (EARTH.pic = t);
}
// What a camera must not go into: the ground, and the houses on it.
function earthTop(x, z) { const t = EARTH.tops, N = EARTH.S + 1; return t && x > 0 && z > 0 && x < N - 1 && z < N - 1 ? Math.max(earthHigh(x, z), t[Math.round(z) * N + Math.round(x)]) : earthY(x, z); }
