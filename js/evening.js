// Halfway Rock on Haven at dusk. Two moons come up over the valley, and nobody says a word.

const EVENING = { g: null, k: 0, film: false, day: -1 }, DUSK_SPOT = { x: 56, z: 87, yaw: 2.0 };
const MOON_FRAG = `varying vec2 vQ; varying vec3 vD; uniform vec3 tone, shade; uniform float seed, K; ${HZ_NOISE}
void main() {
  float r = length(vQ), air = smoothstep(0.015, 0.16, vD.y);
  if (r > 1.0) { float h = exp(-(r - 1.0) * 6.5) * smoothstep(1.7, 1.2, r); gl_FragColor = vec4(mix(vec3(0.95, 0.42, 0.30), tone, 0.3 + 0.7 * air), h * 0.42 * smoothstep(0.0, 0.1, vD.y) * K); return; } // the air around it glows
  vec3 n = vec3(vQ, sqrt(max(0.0, 1.0 - r * r))); vec2 q = n.xy / (0.55 + n.z * 0.75) * 2.2 + seed;
  float sea = smoothstep(0.42, 0.62, n2(q * 1.1) * 0.65 + n2(q * 2.7 + 5.0) * 0.35), fine = n2(q * 9.0) * 0.6 + n2(q * 21.0) * 0.4, pit = smoothstep(0.62, 0.78, n2(q * 5.3 + 9.0));
  vec3 c = mix(tone, shade, sea * 0.6) * (0.82 + 0.3 * fine) * (1.0 - pit * 0.16); c *= 0.30 + 0.70 * pow(n.z, 0.6); c *= 0.66 + 0.40 * smoothstep(-0.75, 0.55, dot(n, normalize(vec3(-0.5, 0.35, 0.65))));
  float haze = smoothstep(0.015, 0.16, vD.y); c = mix(vec3(0.95, 0.42, 0.30), c, 0.35 + 0.65 * haze);
  gl_FragColor = vec4(c * 1.25, mix(0.42, 1.0, smoothstep(1.0, 0.955, r)) * smoothstep(0.012, 0.085, vD.y) * K);
}`;
function moonPair() {
  const g = new THREE.Group();
  for (const [tone, shade, seed, size, side, up] of [['#ffb469', '#a85a34', 3.1, 0.125, 0.045, 0.035], ['#dcecff', '#8ea6cc', 11.7, 0.044, 0.275, 0.105]]) {
    const m = new THREE.Mesh(geo('moon-disc', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: true, uniforms: { tone: { value: new THREE.Color(tone) }, shade: { value: new THREE.Color(shade) }, seed: { value: seed }, K: { value: 0 } }, fragmentShader: MOON_FRAG,
      vertexShader: 'varying vec2 vQ; varying vec3 vD; void main() { vQ = position.xy * 1.7; vec4 w = modelMatrix * vec4(position * 1.7, 1.0); vD = normalize(w.xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }' }));
    m.frustumCulled = false; m.renderOrder = -2; m.userData = { size, side, up }; g.add(m);
  }
  return g;
}
const duskClock = () => { const c = G.clock % DAY_CYCLE.length; return c > DAY_CYCLE.duskStart - 1 && c < DAY_CYCLE.nightStart + 40; };

function stepEvening(dt) {
  if (G.planet.id !== 'haven' || G.cine || G.dialogue || G.prologue || G.flight || G.kart) return;
  const p = G.player, d = Math.hypot(p.x / PX - DUSK_SPOT.x, p.y / PX - DUSK_SPOT.z); if (d > 3.6) { EVENING.near = 0; return; }
  if (G.combatT > 0 || G.enemies.some(e => e.aware && !e.dead && dist(e.x, e.y, p.x, p.y) < 700)) return;
  EVENING.near = (EVENING.near || 0) + dt; const a = anomState(G.prog), today = Math.floor(G.clock / DAY_CYCLE.length);
  if (duskClock()) { if (EVENING.near > 1.2 && EVENING.day !== today) { EVENING.day = today; moonrise(a); } }
  else if (EVENING.near > 5 && !a.said.moons && !a.said.dusk) { a.said.dusk = 1; oddSay('hero', 'Good place to sit. It must be something, at dusk.'); }
}
function moonrise(a) {
  const p = G.player, S = DUSK_SPOT, c = Math.cos(S.yaw), s = Math.sin(S.yaw), x = S.x + c * 1.5, z = S.z + s * 1.5; p.x = x * PX; p.y = z * PX; p.angle = R.cam.yaw = S.yaw; p.vx = p.vy = 0;
  const y = terrainY(x, z); EVENING.film = true; EVENING.k = 0; scoreHush(13);
  if (AUDIO.ctx && NATURE.out) { NATURE.out.gain.setValueAtTime(0.9, AUDIO.ctx.currentTime); for (const [f, v, w, q] of [[73.4, 0.14, 0, 0], [110, 0.09, 0.6, -0.4], [146.8, 0.08, 1.2, 0.4], [220, 0.05, 2.2, -0.6], [293.7, 0.04, 3.4, 0.6], [370, 0.03, 4.8, 0], [440, 0.022, 6, -0.3]]) for (const dt of [0.997, 1.003]) voice('triangle', f * dt, f * dt, 12.5 - w, v, w, q, 3.2); }
  playCine([{ dur: 11.5, fov: 40, at: (t, pos, look) => { const k = easeIO(t), b = 3.1 + k * 0.7; pos.set(x - c * b - s * 0.85, y + 1.5 + k * 0.12, z - s * b + c * 0.85); look.set(x + c * 20 - s * 2, y + 2.6 + k * 1.7, z + s * 20 + c * 2); }, tick: t => { EVENING.k = easeIO(clamp((t - 0.05) / 0.85, 0, 1)); } }],
    () => { EVENING.film = false; EVENING.k = 1; R.cam.ready = false; if (!a.said.moons) { a.said.moons = 1; G.player.hp = maxHp(); } saveGame(); }, { rare: true });
}
function viewEvening(dt) {
  const E = EVENING; if (E.g && E.g.parent !== R.world) { E.g = null; if (!E.film) E.k = 0; }
  const on = G.planet && G.planet.id === 'haven' && E.k > 0 && (E.film || nightAmount() > 0.02) && !G.flight; if (!on) { if (E.g) E.g.visible = false; if (!E.film) E.k = 0; return; }
  if (!E.g) { E.g = moonPair(); R.world.add(E.g); } E.g.visible = true;
  if (!E.film) E.k = Math.min(2, E.k + dt * 0.012); // they go on climbing, slowly
  for (const m of E.g.children) { const u = m.userData, az = DUSK_SPOT.yaw + u.side, el = -0.10 + E.k * 0.235 + u.up * Math.min(1, E.k); m.position.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).multiplyScalar(700).add(R.camera.position); m.scale.setScalar(u.size * 700); m.quaternion.copy(R.camera.quaternion); m.lookAt(R.camera.position); m.material.uniforms.K.value = E.film ? 1 : clamp(nightAmount() * 8, 0, 1); }
}
