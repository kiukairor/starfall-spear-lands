setTimeout(() => {
  const out = [];
  try {
    localStorage.clear(); $('btn-new').click();
    for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
    AvatarCreator.finish();
    G.prog.story.step = 22; G.prog.unlocked = PLANETS.map(p => p.id);
    const st = currentStep(); out.push('step ' + st.type + ' ' + st.boss);
    loadPlanet('kesh');
    const z = ZONE_BY_ID[st.zone];
    G.player.x = z.cx + st.dx + 150; G.player.y = z.cy + st.dy + 150;
    for (let k = 0; k < 30; k++) storyUpdate(0.016);
    const boss = G.enemies.find(e => e.storyBoss);
    out.push('boss ' + (boss && boss.type.id) + ' dialogue ' + !!G.dialogue);
    let k = 0;
    for (; k < 600; k++) { G.player.hp = 999; G.player.invuln = 99; update(1 / 60); if (!G.enemies.includes(boss)) break; }
    out.push('after sim k=' + k + ' in list ' + G.enemies.includes(boss) + ' dead ' + boss.dead + ' hp ' + boss.hp + ' step ' + G.prog.story.step + ' dialogue ' + !!G.dialogue);
  } catch (e) { out.push('EXC ' + e.message + e.stack); }
  out.push('errs ' + JSON.stringify(window.__errs));
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
