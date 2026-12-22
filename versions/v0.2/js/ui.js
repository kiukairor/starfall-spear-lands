// DOM user interface: screens, HUD, toasts, shop and modals.

const $ = id => document.getElementById(id);

function showScreen(id) { $(id).classList.remove('hidden'); }
function hideScreen(id) { $(id).classList.add('hidden'); }

function setText(el, text) {
  if (el._text !== text) { el.textContent = text; el._text = text; }
}

// ---------- Toasts and banners ----------

function toast(text, color = '#fff') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.style.color = color;
  el.textContent = text;
  const box = $('hud-messages');
  box.appendChild(el);
  while (box.children.length > 5) box.firstChild.remove();
  setTimeout(() => el.remove(), 4000);
}

function banner(title, subtitle = '') {
  const el = $('hud-banner');
  el.innerHTML = '';
  const h = document.createElement('div');
  h.className = 'banner-title';
  h.textContent = title;
  const s = document.createElement('div');
  s.className = 'banner-sub';
  s.textContent = subtitle;
  el.append(h, s);
  el.classList.remove('show');
  void el.offsetWidth; // restart the CSS animation
  el.classList.add('show');
}

// ---------- Modal (death, victory) ----------

function showModal(title, text, buttonLabel, onClose) {
  G.modal = true;
  G.paused = true;
  $('modal-title').textContent = title;
  $('modal-text').textContent = text;
  const btn = $('modal-btn');
  btn.textContent = buttonLabel;
  btn.onclick = () => {
    hideScreen('modal-screen');
    G.modal = false;
    G.paused = false;
    if (onClose) onClose();
  };
  showScreen('modal-screen');
}

// ---------- HUD ----------

function updateHud() {
  const p = G.player;
  const prog = G.prog;
  const max = maxHp();
  $('hud-hp-fill').style.width = `${Math.max(0, p.hp / max) * 100}%`;
  setText($('hud-hp-text'), `${Math.ceil(Math.max(0, p.hp))} / ${max}`);
  setText($('hud-name'), prog.avatar.name);
  setText($('hud-gold'), `${prog.gold}`);
  setText($('hud-kills'), `${prog.kills}`);
  setText($('hud-potions'), `${prog.potions}/${ECONOMY.maxPotions}`);

  const income = landIncome();
  setText($('hud-income'), income ? `+${income} gold every ${ECONOMY.incomeInterval}s from your lands` : 'Conquer lands to earn gold over time');
  const next = ECONOMY.killMilestones[prog.milestonesClaimed];
  setText($('hud-milestone'), next ? `Next weapon reward at ${next} kills` : 'All kill rewards claimed!');

  const sig = prog.weapons.join(',') + '|' + prog.equipped;
  const list = $('hud-weapons');
  if (list._sig !== sig) {
    list._sig = sig;
    list.innerHTML = '';
    prog.weapons.forEach((id, i) => {
      const row = document.createElement('div');
      row.className = 'weapon-row' + (id === prog.equipped ? ' equipped' : '');
      row.textContent = `${i + 1}. ${WEAPONS[id].name}`;
      list.appendChild(row);
    });
  }

  const z = G.currentZone;
  if (z) {
    const owned = prog.owned[z.id];
    setText($('hud-zone-name'), `${z.name}${z.tier ? ` · Tier ${z.tier}` : ''}`);
    const kills = prog.zoneKills[z.id] || 0;
    setText($('hud-zone-status'), owned ? '★ Your land: safe, and you heal here' : `Conquest: ${kills} / ${z.killsToConquer} kills`);
    $('hud-zone-fill').style.width = owned ? '100%' : `${(kills / z.killsToConquer) * 100}%`;
    $('hud-zone-fill').classList.toggle('owned', !!owned);
  }

  setText($('hud-clock'), clockLabel());
  setText($('hud-camera'), `📷 ${CAMERA_MODES[R.cam.mode].label} (C)`);
  const raidBox = $('hud-raid');
  if (G.raid) {
    setText(raidBox, `⚔️ ${G.raid.name} is raiding ${G.raid.zone.name}! ${Math.ceil(G.raid.timeLeft)}s left`);
    raidBox.classList.remove('hidden');
  } else {
    raidBox.classList.add('hidden');
  }
  const thiefText = prog.thieves.map(t => `🗡 ${WEAPONS[t.weapon].name} → ${ZONE_BY_ID[t.zone].name}`).join('\n');
  setText($('hud-thieves'), thiefText ? `Stolen spears:\n${thiefText}` : '');

  const prompt = $('hud-prompt');
  if (G.nearShop && !G.paused) {
    setText(prompt, `Press E to open ${G.nearShop.shop.name}`);
    prompt.classList.remove('hidden');
  } else if (G.nearLockedShop && !G.paused) {
    setText(prompt, `Conquer ${G.nearLockedShop.name} to unlock this shop`);
    prompt.classList.remove('hidden');
  } else {
    prompt.classList.add('hidden');
  }

  drawMinimap();
}

function drawMinimap() {
  const c = $('minimap');
  const m = c.getContext('2d');
  const cell = 40, gap = 3, pad = 2;
  const prog = G.prog;
  m.clearRect(0, 0, c.width, c.height);
  for (const z of ZONES) {
    const x = pad + z.col * (cell + gap), y = pad + z.row * (cell + gap);
    m.fillStyle = THEMES[z.theme].ground;
    m.fillRect(x, y, cell, cell);
    const raided = G.raid && G.raid.zone === z;
    if (!prog.owned[z.id]) {
      m.fillStyle = 'rgba(0,0,0,0.5)';
      m.fillRect(x, y, cell, cell);
      m.fillStyle = '#fff';
      m.font = 'bold 11px system-ui, sans-serif';
      m.textAlign = 'center';
      m.fillText(`T${z.tier}`, x + cell / 2, y + cell / 2 + 4);
    } else {
      m.fillStyle = prog.avatar.outfit;
      m.fillRect(x + cell - 12, y + 4, 8, 6);
      m.fillStyle = '#3a2a1e';
      m.fillRect(x + cell - 13, y + 4, 2, 14);
    }
    if (prog.thieves.some(t => t.zone === z.id)) {
      m.fillStyle = '#c08aff';
      m.font = '14px system-ui, sans-serif';
      m.textAlign = 'left';
      m.fillText('🗡', x + 3, y + cell - 5);
    }
    m.lineWidth = 2;
    m.strokeStyle = raided ? (Math.sin(G.time * 8) > 0 ? '#ff2a2a' : '#5a0000')
      : G.currentZone === z ? '#fff' : (prog.owned[z.id] ? '#ffd54a' : 'rgba(0,0,0,0.6)');
    m.strokeRect(x, y, cell, cell);
  }
  const scale = (cell + gap) / WORLD.zoneSize;
  const px = pad + G.player.x * scale, py = pad + G.player.y * scale;
  m.fillStyle = '#ff3b3b';
  m.beginPath(); m.arc(px, py, 3.5, 0, Math.PI * 2); m.fill();
  m.strokeStyle = '#ff3b3b'; m.lineWidth = 2;
  m.beginPath(); m.moveTo(px, py); m.lineTo(px + Math.cos(G.player.angle) * 9, py + Math.sin(G.player.angle) * 9); m.stroke();
}

// ---------- Shop ----------

function openShop(z) {
  G.shopZone = z;
  G.paused = true;
  renderShop();
  showScreen('shop-screen');
}

function closeShop() {
  G.shopZone = null;
  G.paused = false;
  hideScreen('shop-screen');
}

function weaponStats(w) {
  const parts = [`Damage ${w.damage}`, `Reach ${w.reach}`, `Speed ${(1 / w.cooldown).toFixed(1)}/s`];
  if (w.width >= 30) parts.push('Wide hit');
  if (w.lifesteal) parts.push(`Lifesteal ${w.lifesteal * 100}%`);
  if (w.burn) parts.push(`Burn ${w.burn}/s`);
  if (w.slow) parts.push('Slows');
  if (w.poison) parts.push(`Poison ${w.poison}/s`);
  if (w.stun) parts.push('Stuns');
  if (w.dayBonus) parts.push(`+${w.dayBonus * 100}% by day`);
  if (w.nightBonus) parts.push(`+${w.nightBonus * 100}% at night`);
  return parts.join(' · ');
}

function shopCard(title, desc, stats, buttonLabel, action, enabled) {
  return `<div class="shop-card">
    <div class="shop-card-info">
      <div class="shop-card-title">${title}</div>
      <div class="shop-card-desc">${desc}</div>
      ${stats ? `<div class="shop-card-stats">${stats}</div>` : ''}
    </div>
    <button class="btn small${enabled ? ' primary' : ''}" data-action="${action}" ${enabled ? '' : 'disabled'}>${buttonLabel}</button>
  </div>`;
}

function renderShop() {
  const z = G.shopZone;
  const prog = G.prog;
  $('shop-title').textContent = z.shop.name;
  $('shop-gold').textContent = `Your gold: ${prog.gold}`;
  let html = '<h3>Weapons</h3>';
  for (const id of z.shop.weapons) {
    const w = WEAPONS[id];
    const owned = prog.weapons.includes(id);
    if (owned) {
      const equipped = prog.equipped === id;
      html += shopCard(w.name, w.desc, weaponStats(w), equipped ? 'Equipped' : 'Equip', `equip:${id}`, !equipped);
    } else {
      html += shopCard(w.name, w.desc, weaponStats(w), `Buy · ${w.price} gold`, `buy:${id}`, prog.gold >= w.price);
    }
  }
  html += '<h3>Supplies</h3>';
  const full = prog.potions >= ECONOMY.maxPotions;
  html += shopCard('Health Potion', `Restores ${ECONOMY.potionHeal} HP. Press H to drink. You have ${prog.potions}/${ECONOMY.maxPotions}.`, '',
    full ? 'Full' : `Buy · ${ECONOMY.potionPrice} gold`, 'potion', !full && prog.gold >= ECONOMY.potionPrice);
  if (z.shop.upgrades) {
    const lvl = prog.maxHpLevel;
    const price = hpUpgradePrice();
    const maxed = lvl >= ECONOMY.hpUpgradeMax;
    html += shopCard(`Tougher Armor (level ${lvl}/${ECONOMY.hpUpgradeMax})`, `+${PLAYER.hpPerLevel} max HP permanently.`, '',
      maxed ? 'Maxed' : `Buy · ${price} gold`, 'hp', !maxed && prog.gold >= price);
  }
  if (z.shop.purse) {
    html += shopCard('Iron Purse', 'Thieves steal only half as much gold from you.', '',
      prog.purse ? 'Owned' : `Buy · ${ECONOMY.pursePrice} gold`, 'purse', !prog.purse && prog.gold >= ECONOMY.pursePrice);
  }
  $('shop-items').innerHTML = html;
}

function hpUpgradePrice() {
  return ECONOMY.hpUpgradeBase * (G.prog.maxHpLevel + 1);
}

function handleShopAction(action) {
  const prog = G.prog;
  const [kind, id] = action.split(':');
  if (kind === 'buy') {
    const w = WEAPONS[id];
    if (prog.gold < w.price || prog.weapons.includes(id)) return;
    prog.gold -= w.price;
    grantWeapon(id, false);
    prog.equipped = id;
    toast(`Bought ${w.name}!`, '#ffd54a');
  } else if (kind === 'equip') {
    prog.equipped = id;
  } else if (kind === 'potion') {
    if (prog.gold < ECONOMY.potionPrice || prog.potions >= ECONOMY.maxPotions) return;
    prog.gold -= ECONOMY.potionPrice;
    prog.potions++;
  } else if (kind === 'purse') {
    if (prog.gold < ECONOMY.pursePrice || prog.purse) return;
    prog.gold -= ECONOMY.pursePrice;
    prog.purse = true;
  } else if (kind === 'hp') {
    const price = hpUpgradePrice();
    if (prog.gold < price || prog.maxHpLevel >= ECONOMY.hpUpgradeMax) return;
    prog.gold -= price;
    prog.maxHpLevel++;
    G.player.hp += PLAYER.hpPerLevel;
  }
  saveGame();
  renderShop();
}

function initUi() {
  $('shop-items').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (btn && !btn.disabled) handleShopAction(btn.dataset.action);
  });
  $('shop-close').onclick = closeShop;
  $('pause-resume').onclick = () => togglePause(false);
  $('pause-quit').onclick = quitToMenu;
}
