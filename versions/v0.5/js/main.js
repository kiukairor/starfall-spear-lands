// Entry point: menu flow and boot.

function showMenu() {
  const save = loadSave();
  const cont = $('btn-continue');
  if (save) {
    cont.textContent = `Continue as ${save.avatar.name} · ${chapterOf(save.story.step).split(' · ')[0]}`;
    cont.classList.remove('hidden');
  } else {
    cont.classList.add('hidden');
  }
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
    if (!save) return;
    hideScreen('menu-screen');
    startGame(save);
    if (save.story.step > 0) openJournal(true);
  };
  $('btn-new').onclick = () => {
    if (loadSave() && !confirm('Start a new game? Your current hero and progress will be replaced.')) return;
    hideScreen('menu-screen');
    showIntro(STORY_INTRO, () => AvatarCreator.open(avatar => {
      const prog = newProgress(avatar);
      writeSave(prog);
      startGame(prog);
    }));
  };
  $('av-random').onclick = () => AvatarCreator.randomize();
  $('av-start').onclick = () => AvatarCreator.finish();
  $('av-name').addEventListener('keydown', e => { if (e.key === 'Enter') AvatarCreator.finish(); });

  showMenu();
  requestAnimationFrame(frame);
}

boot();
