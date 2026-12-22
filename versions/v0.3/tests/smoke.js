setTimeout(() => {
  const out = [];
  try {
    out.push('errors at boot: ' + JSON.stringify(window.__errs));
    localStorage.clear();
    $('btn-new').click();
    for (let i = 0; i < 10 && !$('intro-screen').classList.contains('hidden'); i++) $('intro-next').click();
    out.push('avatar screen visible: ' + !$('avatar-screen').classList.contains('hidden'));
    $('av-name').value = 'Nova';
    AvatarCreator.finish();
    out.push('running: ' + G.running + ' planet ' + G.planet.id + ' step ' + G.prog.story.step);
    for (let i = 0; i < 120; i++) { update(1 / 60); if (i % 20 === 0) { render3d(1 / 60); updateHud(); } }
    out.push('frame ok, calls ' + R.renderer.info.render.calls + ' tris ' + R.renderer.info.render.triangles);
  } catch (e) { out.push('EXC ' + e.message + '\n' + e.stack); }
  out.push('errors: ' + JSON.stringify(window.__errs));
  const pre = document.createElement('pre'); pre.id = 'testlog'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
