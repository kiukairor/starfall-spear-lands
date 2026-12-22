setTimeout(() => {
  const out = [];
  try {
    class FakeCtx extends OfflineAudioContext { constructor() { super(2, 44100 * 5, 44100); } get state() { return 'running'; } resume() {} }
    window.AudioContext = FakeCtx;
    localStorage.clear(); $('btn-new').click();
    for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
    AvatarCreator.finish();
    audioCtx();
    for (let i = 0; i < 100; i++) { update(1 / 60); updateMusic(1 / 60); musicTick(); }
    out.push('outpost track: ' + (AUDIO.track && AUDIO.track.key));
    const z = ZONE_BY_ID.scrap_fields; G.player.x = z.cx; G.player.y = z.cy + 200;
    for (let i = 0; i < 120; i++) { update(1 / 60); updateMusic(1 / 60); musicTick(); }
    out.push('scrap track: ' + AUDIO.track.key);
    startKart(10); for (let i = 0; i < 30; i++) { update(1 / 60); updateMusic(1 / 60); musicTick(); }
    out.push('kart track: ' + AUDIO.track.key); exitKart();
    G.enemies.push(makeEnemy(ENEMY_TYPES.scrap_titan, z, z.cx, z.cy, { spawnT: 0, storyBoss: true }));
    for (let i = 0; i < 30; i++) { updateMusic(1 / 60); musicTick(); }
    out.push('boss track: ' + AUDIO.track.key);
    for (const st in MUSIC_STYLES) { playTrack(st + '|haven|'); for (let i = 0; i < 40; i++) { AUDIO.track.nextTime = 0; musicTick(); } }
    out.push('all styles scheduled: ' + Object.keys(MUSIC_STYLES).length);
  } catch (e) { out.push('EXC ' + e.message + ' ' + e.stack); }
  out.push('errs ' + JSON.stringify(window.__errs));
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
