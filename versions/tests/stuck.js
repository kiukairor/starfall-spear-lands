setTimeout(() => {
  const out = [];
  try {
    localStorage.clear(); $('btn-new').click();
    for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
    AvatarCreator.finish();
    for (const z of G.zones) G.prog.owned[z.id] = true;
    const run = (stepIdx, zoneId, nightFlag, label) => {
      G.dialogue = null; startStep(stepIdx); { let q = 0; while (G.dialogue && q++ < 200) { advanceDialogue(); advanceDialogue(); } }
      G.enemies = [];
      const z = ZONE_BY_ID[zoneId];
      G.player.x = z.cx; G.player.y = z.cy;
      if (nightFlag !== null) G.clock = nightFlag ? 170 : 20;
      const types = new Set();
      let k = 0;
      for (; k < 60 * 120 && G.prog.story.step === stepIdx; k++) {
        G.player.hp = 999; G.player.invuln = 99; let q = 0; while (G.dialogue && q++ < 200) { advanceDialogue(); advanceDialogue(); }
        update(1 / 60);
        for (const e of G.enemies) if (!e.dead && e.spawnT <= 0 && e.zone === zoneId) { types.add(e.type.id); killEnemy(e); }
        for (const pk of G.pickups) if (pk.kind === 'quest') { G.player.x = pk.x; G.player.y = pk.y; }
      }
      out.push(`dbg miss=${G.prog.story.miss} count=${G.prog.story.count} pickups=${G.pickups.map(p=>p.kind).join(",")} step=${JSON.stringify(currentStep().type)}`);
      out.push(`${label}: night=${isNight()} step ${stepIdx}->${G.prog.story.step} after ${(k / 60).toFixed(1)}s, types ${[...types].join(',')} ${G.prog.story.step > stepIdx ? 'PASS' : 'FAIL'}`);
    };
    run(1, 'overgrown_ruins', null, 'kill in owned ruins');
    run(3, 'scrap_fields', true, 'power cells in owned scrap fields at night');
    run(3, 'scrap_fields', false, 'power cells in owned scrap fields by day');
    out.push('owned calm check: ' + (() => { G.prog.story.step = 6; G.enemies = []; const z = ZONE_BY_ID['whisper_woods']; G.player.x = z.cx; G.player.y = z.cy; for (let k = 0; k < 300; k++) update(1/60); return G.enemies.filter(e => e.zone === 'whisper_woods' && !e.type.special).length === 0 ? 'PASS' : 'FAIL'; })());
    // Journal: every step's location/how-to text, every chapter tab, replay, keys.
    let bad = 0;
    MAIN_QUEST.forEach((st, i) => { try { stepWhere(st); if (!stepHowTo(st)) bad++; } catch (err) { bad++; out.push('step ' + i + ' ' + err.message); } });
    out.push('journal texts for ' + MAIN_QUEST.length + ' steps: ' + (bad ? 'FAIL' : 'PASS'));
    G.dialogue = null; G.paused = false; G.prog.story.step = 20;
    onKeyPress('j');
    const opened = G.journal && !$('journal-screen').classList.contains('hidden');
    let chOk = true;
    for (const b of document.querySelectorAll('#journal-chapters button:not([disabled])')) { b.click(); if (!$('journal-content').innerHTML.length) chOk = false; }
    out.push('journal opens with J and every chapter renders: ' + (opened && chOk && document.querySelectorAll('#journal-chapters button:not([disabled])').length === 5 ? 'PASS' : 'FAIL'));
    onKeyPress('j');
    out.push('J closes it and unpauses: ' + (!G.journal && !G.paused ? 'PASS' : 'FAIL'));
    G.avatarNameTest = G.prog.avatar.name; G.prog.avatar.name = '<b>x</b>'; openJournal(true);
    out.push('names are escaped: ' + (!$('journal-content').querySelector('b') ? 'PASS' : 'FAIL'));
    G.prog.avatar.name = G.avatarNameTest;
    $('journal-replay').click();
    out.push('replay plays a conversation: ' + (G.dialogue && !G.journal ? 'PASS' : 'FAIL'));
    G.dialogue = null; hideScreen('dialogue');
    out.push('dark skin tones offered: ' + (AVATAR_OPTIONS[0].values.length === 12 ? 'PASS' : 'FAIL'));
    out.push('grass built: ' + (R.grass ? R.grass.count : 'none') + ' tufts, quality ' + GFX.quality);
    toggleGraphics(); render3d(1 / 60); const lowOk = GFX.quality === 'low'; toggleGraphics(); render3d(1 / 60);
    out.push('graphics toggle: ' + (lowOk && GFX.quality === 'high' && $('pause-gfx').textContent.includes('Beautiful') ? 'PASS' : 'FAIL'));
  } catch (e) { out.push('EXC ' + e.message + e.stack); }
  out.push('errs ' + JSON.stringify(window.__errs));
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
