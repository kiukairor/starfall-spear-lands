setTimeout(() => {
  const out = [];
  try {
    localStorage.clear(); $('btn-new').click();
    for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
    AvatarCreator.finish();
    G.dialogue = null; hideScreen('dialogue');
    grantWeapon('pulse_blaster', false); G.prog.equipped = 'pulse_blaster';
    const z = ZONE_BY_ID.overgrown_ruins;
    // Find open ground with a clear 360 px line of fire to the east.
    let ox = 0, oy = 0;
    for (let tries = 0; tries < 400; tries++) {
      const x = z.x0 + 80 + Math.random() * (ZS - 520), y = z.y0 + 80 + Math.random() * (ZS - 160);
      let clear = true;
      for (let k = -10; k <= 360 && clear; k += 6) for (const dy of [-60, 0, 60]) if (blockedAt(x + k, y + dy, 8, true) || waterDepthAt(x, y, z) > 0) clear = false;
      if (clear) { ox = x; oy = y; break; }
    }
    out.push('open ground found: ' + (ox ? 'yes' : 'no'));
    z.cx0 = z.cx; const Z = { cx: ox, cy: oy };
    const trial = (label, setup, expectHit) => {
      G.enemies = []; G.shots = [];
      G.player.x = Z.cx; G.player.y = Z.cy; G.player.angle = 0; G.player.hp = 999; G.player.invuln = 99;
      const e = makeEnemy(ENEMY_TYPES.scrap_drone, z, Z.cx + 300, Z.cy, { spawnT: 0 });
      e.type = Object.assign({}, e.type, { speed: 0, aggro: 0 }); e.hp = e.maxHp = 9999;
      G.enemies.push(e);
      let hits = 0, shots = 0;
      for (let k = 0; k < 20; k++) {
        setup(e);
        render3d(1 / 60);
        G.player.atkCd = 0; G.player.atkT = -1; AIM.heat = 0;
        const before = e.hp;
        startAttack(G.player, currentWeapon()); shots++;
        let minD = 1e9, why = 'life';
        for (let f = 0; f < 40; f++) { for (const sh of G.shots) { minD = Math.min(minD, dist(sh.x, sh.y, e.x, e.y)); if (blockedAt(sh.x, sh.y, 3, true)) why = 'blocked@' + Math.round(sh.x - Z.cx); } updateShots(1 / 60); e.x = Z.cx + 300; e.y = Z.cy; }
        if (k < 0) out.push(`  dbg r=${e.r} minD=${Math.round(minD)} ${why} angle=${G.player.angle.toFixed(3)} fly=${e.type.fly}`);
        if (e.hp < before) hits++;
      }
      out.push(`${label}: ${hits}/${shots} hits ${expectHit ? (hits >= 16 ? 'PASS' : 'FAIL') : (hits <= 2 ? 'PASS' : 'FAIL')}`);
    };
    const pointAt = (wx, wy) => { render3d(1 / 60); const s = project(wx / PX, AIM_HEIGHT, wy / PX); AIM.sx = s.x; AIM.sy = s.y; AIM.lastMove = performance.now() / 1000; render3d(1 / 60); applyMouseAim(G.player, false); };
    trial('mouse on the enemy', e => pointAt(e.x, e.y), true);
    trial('mouse 35 degrees off', e => pointAt(G.player.x + Math.cos(0.6) * 300, G.player.y + Math.sin(0.6) * 300), false);
    trial('mouse 3 degrees off (small aim help)', e => pointAt(G.player.x + Math.cos(0.045) * 300, G.player.y + Math.sin(0.045) * 300), true);
    AIM.lastMove = -99;
    trial('keyboard facing 30 degrees off (used to lock on)', e => { G.player.angle = 0.52; }, false);
    trial('keyboard facing the enemy', e => { G.player.angle = 0.02; }, true);
    out.push('crosshair mode on: ' + (() => { AIM.lastMove = performance.now() / 1000; render3d(1/60); return document.body.classList.contains('aiming') ? 'PASS' : 'FAIL'; })());
  } catch (e) { out.push('EXC ' + e.message + e.stack); }
  out.push('errs ' + JSON.stringify(window.__errs));
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
