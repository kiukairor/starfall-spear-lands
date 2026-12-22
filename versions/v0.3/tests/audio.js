setTimeout(() => {
  const out = [];
  try {
    // Fake a running context on top of an OfflineAudioContext so every node type is exercised.
    class FakeCtx extends OfflineAudioContext { constructor() { super(2, 44100 * 5, 44100); } get state() { return 'running'; } resume() {} }
    window.AudioContext = FakeCtx;
    audioCtx();
    G.planet = PLANET_BY_ID.haven;
    for (const name in SFX) sfx(name);
    startMusic(); stopMusic(); startMusic();
    toggleMute; out.push('audio ok, sounds: ' + Object.keys(SFX).length);
  } catch (e) { out.push('EXC ' + e.message + ' ' + e.stack); }
  out.push('errs ' + JSON.stringify(window.__errs));
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
