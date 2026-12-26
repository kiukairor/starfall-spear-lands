// Entry point: menu flow and boot.

function showMenu() {
  SAVE_SLOT = SAVE_KEY; captainLabels(); brightLines(); tooDarkLine();
  const save = loadSave();
  $('btn-continue').classList.toggle('hidden', !save);
  $('btn-continue').classList.toggle('minor', false);
  if (save) $('continue-info').textContent = `${save.avatar.name} · ${chapterTitle(save.story.step)}`;
  openTitle(save);
  $('title-place').textContent = 'v0.24.1';
  hideScreen('hud');
  hideScreen('pause-btn');
  showScreen('menu-screen'); readyTitle();
}

function boot() { // js/ready.js: a step per picture, so that the page lives meanwhile
  const [ask, , ...rest] = readySteps('haven', loadSave() || {}); // the helpers carve while the land is reckoned
  readyRun([ask, ...PLANETS.map(p => () => landField(p.id)), prepareZones, bootGame, ...rest, () => { showMenu(); requestAnimationFrame(nextPicture); setTimeout(photographPeople, 900); readyEarly(); }]);
}
function bootGame() {
  initRenderer(); samePrograms(R.renderer); // js/ready.js
  resizeRenderer();
  window.addEventListener('resize', resizeRenderer);
  window.addEventListener('beforeunload', () => { if (G.running) saveGame(); });
  initUi();

  $('btn-continue').onclick = () => {
    const save = loadSave();
    if (!save || earthWaits(save.planet, () => $('btn-continue').onclick())) return;
    readyLand(save.planet, () => {
    hideScreen('menu-screen');
    startGame(save);
    readyThen(() => { recapStory(); if (save.newLevel) toast(`Difficulty: ${challenge().name}. You can change it in the pause menu.`, '#ffd98a'); }, true);
    }, save);
  };
  $('btn-new').onclick = () => {
    if (loadSave() && !confirm('Start a new game? Your current hero and progress will be replaced.')) return;
    hideScreen('menu-screen');
    AvatarCreator.open((avatar, level) => {
      const prog = newProgress(avatar);
      prog.difficulty = level; if (level === 'breaker') { prog.guide = 0; prog.guideAsk = 1; } // Starbreaker begins without the guide and offers it once, quietly (js/leads.js)
      startKit(prog);
      writeSave(prog);
      readyLand(prog.planet, () => startGame(prog), prog);
    });
  };
  initCaptain();
  $('btn-gfx').onclick = toggleGraphics;
  $('av-random').onclick = () => AvatarCreator.randomize();
  $('av-start').onclick = () => AvatarCreator.finish();
  $('av-name').addEventListener('keydown', e => { if (e.key === 'Enter') AvatarCreator.finish(); });

}

boot();
