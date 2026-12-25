// Entry point: menu flow and boot.

function showMenu() {
  SAVE_SLOT = SAVE_KEY; captainLabels(); brightLines(); tooDarkLine();
  const save = loadSave();
  $('btn-continue').classList.toggle('hidden', !save);
  $('btn-continue').classList.toggle('minor', false);
  if (save) $('continue-info').textContent = `${save.avatar.name} · ${chapterTitle(save.story.step)}`;
  openTitle(save);
  $('title-place').textContent = 'v0.21';
  hideScreen('hud');
  hideScreen('pause-btn');
  showScreen('menu-screen');
}

function boot() {
  prepareZones();
  initRenderer();
  resizeRenderer();
  window.addEventListener('resize', resizeRenderer);
  window.addEventListener('beforeunload', () => { if (G.running) saveGame(); });
  initUi();

  $('btn-continue').onclick = () => {
    const save = loadSave();
    if (!save || earthWaits(save.planet, () => $('btn-continue').onclick())) return;
    hideScreen('menu-screen');
    startGame(save);
    recapStory();
    if (save.newLevel) toast(`Difficulty: ${challenge().name}. You can change it in the pause menu.`, '#ffd98a');
  };
  $('btn-new').onclick = () => {
    if (loadSave() && !confirm('Start a new game? Your current hero and progress will be replaced.')) return;
    hideScreen('menu-screen');
    AvatarCreator.open((avatar, level) => {
      const prog = newProgress(avatar);
      prog.difficulty = level;
      startKit(prog);
      writeSave(prog);
      startGame(prog);
    });
  };
  initCaptain();
  $('btn-gfx').onclick = toggleGraphics;
  $('av-random').onclick = () => AvatarCreator.randomize();
  $('av-start').onclick = () => AvatarCreator.finish();
  $('av-name').addEventListener('keydown', e => { if (e.key === 'Enter') AvatarCreator.finish(); });

  showMenu();
  requestAnimationFrame(nextPicture);
  setTimeout(photographPeople, 900);
}

boot();
